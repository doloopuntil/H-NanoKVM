use std::{
    fs,
    path::PathBuf,
    sync::{Mutex, OnceLock},
};

use argon2::{
    Argon2,
    password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash},
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use subtle::ConstantTimeEq;

use crate::{
    AppError, Result,
    auth::{preferences::Preferences, role::Role, token::random_bytes},
    fsutil::write_0600_atomic,
};

pub const LEGACY_DEFAULT_USERNAME: &str = "admin";
pub const LEGACY_DEFAULT_PASSWORD: &str = "admin";

/// Number of single-use recovery codes issued at enrolment.
pub const BACKUP_CODE_COUNT: usize = 9;
/// Characters per backup code. 10 characters over a 32-symbol alphabet is 50
/// bits of entropy.
const BACKUP_CODE_LEN: usize = 10;
/// Crockford-style alphabet with `I`, `O`, `0` and `1` removed so a code read
/// off a screen and typed back cannot be ambiguous. Exactly 32 symbols, which
/// divides 256 evenly and so indexes a random byte without modulo bias.
const BACKUP_CODE_ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TotpConfig {
    /// Base32 shared secret.
    pub secret: String,
    /// SHA-256 hashes of the unused backup codes, hex-encoded.
    ///
    /// Deliberately *not* Argon2, unlike the account password. Argon2's cost
    /// exists to make offline brute force of a guessable, human-chosen secret
    /// expensive; these codes are server-generated with 50 bits of entropy, so
    /// plain preimage resistance is already sufficient. The cost matters here:
    /// one Argon2 verification takes seconds on this board, and checking a
    /// backup code has to compare against every remaining hash.
    #[serde(default)]
    pub backup_codes: Vec<String>,
    /// When enrolment was confirmed, for display only.
    #[serde(default)]
    pub enrolled_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub username: String,
    pub password: String,
    #[serde(default = "Role::admin")]
    pub role: Role,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub totp: Option<TotpConfig>,
    #[serde(default, skip_serializing_if = "Preferences::is_empty")]
    pub preferences: Preferences,
}

#[derive(Serialize, Deserialize)]
struct AccountFile {
    users: Vec<Account>,
}

#[derive(Debug)]
pub struct AccountStore {
    path: PathBuf,
    // Every change reads the file, edits the list and writes it back.
    write_lock: Mutex<()>,
}

impl AccountStore {
    pub fn new(path: PathBuf) -> Self {
        Self {
            path,
            write_lock: Mutex::new(()),
        }
    }

    pub fn exists(&self) -> bool {
        self.path.exists()
    }

    /// Every account, in the order they were created. A file from before roles
    /// holds one bare account, which becomes the Admin.
    pub fn list(&self) -> Result<Vec<Account>> {
        if !self.path.exists() {
            return Ok(Vec::new());
        }
        let data = fs::read_to_string(&self.path)?;
        let invalid =
            |err: serde_json::Error| AppError::Config(format!("invalid account file: {err}"));
        let value: serde_json::Value = serde_json::from_str(&data).map_err(invalid)?;
        if value.get("users").is_some() {
            Ok(serde_json::from_value::<AccountFile>(value)
                .map_err(invalid)?
                .users)
        } else {
            Ok(vec![
                serde_json::from_value::<Account>(value).map_err(invalid)?,
            ])
        }
    }

    pub fn find(&self, username: &str) -> Result<Option<Account>> {
        Ok(self
            .list()?
            .into_iter()
            .find(|account| account.username == username))
    }

    pub fn role_of(&self, username: &str) -> Result<Option<Role>> {
        Ok(self.find(username)?.map(|account| account.role))
    }

    /// Creates the Admin `username`, or replaces that account's password and
    /// keeps its role and enrolment. First-account setup and tests use this;
    /// password changes go through `set_password`.
    pub fn set_account(&self, username: &str, password: &str) -> Result<()> {
        validate_username(username)?;
        validate_password(password)?;
        let hash = hash_password(password)?;
        let _guard = self.lock();
        let mut users = self.list()?;
        match users
            .iter_mut()
            .find(|account| account.username == username)
        {
            Some(account) => account.password = hash,
            None => users.push(Account {
                username: username.to_string(),
                password: hash,
                role: Role::Admin,
                totp: None,
                preferences: Preferences::default(),
            }),
        }
        self.store(&users)
    }

    pub fn seed_legacy_default_account(&self) -> Result<bool> {
        if self.exists() {
            return Ok(false);
        }
        let hash = hash_password_unchecked(LEGACY_DEFAULT_PASSWORD)?;
        let _guard = self.lock();
        self.store(&[Account {
            username: LEGACY_DEFAULT_USERNAME.to_string(),
            password: hash,
            role: Role::Admin,
            totp: None,
            preferences: Preferences::default(),
        }])?;
        Ok(true)
    }

    /// Replaces an existing account's password. Role and two-factor
    /// enrolment stay, so a password change cannot switch two-factor off.
    pub fn set_password(&self, username: &str, password: &str) -> Result<()> {
        validate_password(password)?;
        let hash = hash_password(password)?;
        self.update(username, |account| account.password = hash)
    }

    pub fn create_user(&self, username: &str, password: &str, role: Role) -> Result<()> {
        validate_username(username)?;
        validate_password(password)?;
        let hash = hash_password(password)?;
        let _guard = self.lock();
        let mut users = self.list()?;
        if users.iter().any(|account| account.username == username) {
            return Err(AppError::Conflict("username already exists".to_string()));
        }
        users.push(Account {
            username: username.to_string(),
            password: hash,
            role,
            totp: None,
            preferences: Preferences::default(),
        });
        self.store(&users)
    }

    /// Changes a role. The last Admin cannot be demoted.
    pub fn set_role(&self, username: &str, role: Role) -> Result<()> {
        let _guard = self.lock();
        let mut users = self.list()?;
        let account = find_mut(&mut users, username)?;
        account.role = role;
        require_admin(&users)?;
        self.store(&users)
    }

    /// Removes an account. The last Admin cannot be removed.
    pub fn delete_user(&self, username: &str) -> Result<()> {
        let _guard = self.lock();
        let mut users = self.list()?;
        let before = users.len();
        users.retain(|account| account.username != username);
        if users.len() == before {
            return Err(AppError::NotFound("unknown account".to_string()));
        }
        require_admin(&users)?;
        self.store(&users)
    }

    pub fn preferences(&self, username: &str) -> Result<Preferences> {
        Ok(self
            .find(username)?
            .map(|account| account.preferences)
            .unwrap_or_default())
    }

    /// Replaces the account's whole set of preferences.
    pub fn set_preferences(&self, username: &str, preferences: Preferences) -> Result<()> {
        preferences.validate()?;
        self.update(username, |account| account.preferences = preferences)
    }

    /// Whether any Admin has two-factor auth, which decides if SSH may still
    /// take a password: the root password is the Admin's.
    pub fn admin_totp_enabled(&self) -> Result<bool> {
        Ok(self
            .list()?
            .iter()
            .any(|account| account.role == Role::Admin && account.totp.is_some()))
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, ()> {
        self.write_lock
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    fn update(&self, username: &str, change: impl FnOnce(&mut Account)) -> Result<()> {
        let _guard = self.lock();
        let mut users = self.list()?;
        change(find_mut(&mut users, username)?);
        self.store(&users)
    }

    fn store(&self, users: &[Account]) -> Result<()> {
        let data = serde_json::to_vec(&AccountFile {
            users: users.to_vec(),
        })
        .map_err(|err| AppError::Internal(format!("account serialization failed: {err}")))?;
        write_0600_atomic(&self.path, &data)
    }

    pub fn totp_config(&self, username: &str) -> Result<Option<TotpConfig>> {
        Ok(self.find(username)?.and_then(|account| account.totp))
    }

    pub fn totp_enabled(&self, username: &str) -> Result<bool> {
        Ok(self.totp_config(username)?.is_some())
    }

    pub fn set_totp(&self, username: &str, totp: TotpConfig) -> Result<()> {
        self.update(username, |account| account.totp = Some(totp))
    }

    pub fn clear_totp(&self, username: &str) -> Result<()> {
        self.update(username, |account| account.totp = None)
    }

    /// Spend one backup code. Returns false when it does not match any unused
    /// code; on success the code is removed so it cannot be reused.
    pub fn consume_backup_code(&self, username: &str, code: &str) -> Result<bool> {
        let _guard = self.lock();
        let mut users = self.list()?;
        let account = find_mut(&mut users, username)?;
        let Some(totp) = account.totp.as_mut() else {
            return Ok(false);
        };
        let Some(index) = find_backup_code(&totp.backup_codes, code) else {
            return Ok(false);
        };

        totp.backup_codes.remove(index);
        self.store(&users)?;
        Ok(true)
    }

    pub fn verify(&self, username: &str, password: &str) -> Result<bool> {
        let Some(account) = self.find(username)? else {
            // An unknown name hashes against a stand-in, so it takes as long as a wrong password
            // and does not reveal which names exist.
            verify_password(dummy_hash()?, password)?;
            return Ok(false);
        };
        verify_password(&account.password, password)
    }
}

fn dummy_hash() -> Result<&'static str> {
    static HASH: OnceLock<String> = OnceLock::new();
    if let Some(hash) = HASH.get() {
        return Ok(hash);
    }
    let hash = hash_password_unchecked("not a password anyone has")?;
    Ok(HASH.get_or_init(|| hash))
}

fn find_mut<'a>(users: &'a mut [Account], username: &str) -> Result<&'a mut Account> {
    users
        .iter_mut()
        .find(|account| account.username == username)
        .ok_or_else(|| AppError::BadRequest("unknown account".to_string()))
}

fn require_admin(users: &[Account]) -> Result<()> {
    if users.iter().any(|account| account.role == Role::Admin) {
        Ok(())
    } else {
        Err(AppError::Conflict(
            "at least one administrator is required".to_string(),
        ))
    }
}

pub fn hash_password(password: &str) -> Result<String> {
    validate_password(password)?;
    hash_password_unchecked(password)
}

pub fn validate_account_credentials(username: &str, password: &str) -> Result<()> {
    validate_username(username)?;
    validate_password(password)
}

fn hash_password_unchecked(password: &str) -> Result<String> {
    let hash = Argon2::default()
        .hash_password(password.as_bytes())
        .map_err(|err| AppError::Internal(format!("password hashing failed: {err}")))?;
    Ok(hash.to_string())
}

pub fn verify_password(hash: &str, password: &str) -> Result<bool> {
    let parsed = PasswordHash::new(hash)
        .map_err(|err| AppError::Config(format!("invalid password hash: {err}")))?;
    Ok(Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok())
}

fn validate_username(username: &str) -> Result<()> {
    if username.is_empty() || username.len() > 64 {
        return Err(AppError::BadRequest("invalid username".to_string()));
    }
    if username.contains(['\'', '"', '\\', '/']) || username.chars().any(char::is_control) {
        return Err(AppError::BadRequest("invalid username".to_string()));
    }
    Ok(())
}

/// The longest password an account can have.
pub const MAX_PASSWORD_BYTES: usize = 256;

fn validate_password(password: &str) -> Result<()> {
    if password.len() < 8 || password.len() > MAX_PASSWORD_BYTES {
        return Err(AppError::BadRequest(
            "password must be between 8 and 256 characters".to_string(),
        ));
    }
    if password.contains(['\0', '\r', '\n']) {
        return Err(AppError::BadRequest(
            "password must not contain NUL, CR, or LF".to_string(),
        ));
    }
    Ok(())
}

/// Generate a fresh set of backup codes.
///
/// Returns the codes in the form shown to the user exactly once, paired with
/// the hashes to persist.
pub fn generate_backup_codes() -> (Vec<String>, Vec<String>) {
    let mut plaintext = Vec::with_capacity(BACKUP_CODE_COUNT);
    let mut hashes = Vec::with_capacity(BACKUP_CODE_COUNT);

    for _ in 0..BACKUP_CODE_COUNT {
        let code: String = random_bytes(BACKUP_CODE_LEN)
            .into_iter()
            .map(|byte| BACKUP_CODE_ALPHABET[byte as usize % BACKUP_CODE_ALPHABET.len()] as char)
            .collect();
        hashes.push(hash_backup_code(&code));
        // Grouped for legibility; normalization strips the separator again.
        plaintext.push(format!("{}-{}", &code[..5], &code[5..]));
    }

    (plaintext, hashes)
}

/// Strip formatting so a code matches however the user types it back.
fn normalize_backup_code(code: &str) -> String {
    code.chars()
        .filter(|ch| ch.is_ascii_alphanumeric())
        .collect::<String>()
        .to_ascii_uppercase()
}

fn hash_backup_code(code: &str) -> String {
    let digest = Sha256::digest(normalize_backup_code(code).as_bytes());
    digest.iter().map(|byte| format!("{byte:02x}")).collect()
}

/// Index of the stored hash matching `code`, if any.
///
/// Every candidate is compared even after a match so the time taken does not
/// reveal which code was used or how many remain.
fn find_backup_code(hashes: &[String], code: &str) -> Option<usize> {
    let candidate = hash_backup_code(code);
    let mut found = None;
    for (index, stored) in hashes.iter().enumerate() {
        if bool::from(stored.as_bytes().ct_eq(candidate.as_bytes())) {
            found = Some(index);
        }
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn credential_preflight_rejects_password_protocol_delimiters() {
        for password in [
            "synthetic\npassword",
            "synthetic\rpassword",
            "synthetic\0password",
            "synthetic\r\npassword",
        ] {
            assert!(
                matches!(
                    validate_account_credentials("operator", password),
                    Err(AppError::BadRequest(_))
                ),
                "{password:?}"
            );
        }
    }

    #[test]
    fn credential_preflight_rejects_username_control_characters() {
        let controls = ['\0', '\n', '\r', '\t', '\x1b', '\x7f', '\u{85}'];
        let rejected = controls
            .iter()
            .filter(|control| {
                let username = format!("oper{control}ator");
                matches!(
                    validate_account_credentials(&username, "synthetic password"),
                    Err(AppError::BadRequest(_))
                )
            })
            .count();
        assert_eq!(rejected, controls.len());
    }

    #[test]
    fn credential_preflight_preserves_supported_passwords_and_byte_limits() {
        for username in ["operator", "оператор", "操作员"] {
            for password in [
                "synthetic password with spaces",
                r#"synthetic "quotes" 'spaces' \ ;$()&| password"#,
                "синтетический пароль",
                "synthetic\tpassword",
            ] {
                validate_account_credentials(username, password).unwrap();
            }
        }
        validate_account_credentials(&"a".repeat(64), &"é".repeat(128)).unwrap();
        for (username, password) in [
            ("".to_string(), "synthetic password".to_string()),
            ("a".repeat(65), "synthetic password".to_string()),
            ("operator".to_string(), "a".repeat(7)),
            ("operator".to_string(), "é".repeat(129)),
        ] {
            assert!(validate_account_credentials(&username, &password).is_err());
        }
    }

    #[test]
    fn credential_preflight_does_not_reject_existing_legacy_password_verification() {
        let dir = tempfile::tempdir().unwrap();
        let store = AccountStore::new(dir.path().join("pwd"));
        let password = "synthetic\nlegacy password";
        let hash = hash_password_unchecked(password).unwrap();
        store
            .store(&[Account {
                username: "operator".to_string(),
                password: hash,
                role: Role::Admin,
                totp: None,
                preferences: Preferences::default(),
            }])
            .unwrap();
        assert!(store.verify("operator", password).unwrap());
        assert!(
            !store
                .verify("operator", "synthetic wrong password")
                .unwrap()
        );
    }

    #[test]
    fn argon2_hash_verifies() {
        let hash = hash_password("correct horse battery staple").unwrap();
        assert!(verify_password(&hash, "correct horse battery staple").unwrap());
        assert!(!verify_password(&hash, "wrong password").unwrap());
        assert!(hash.starts_with("$argon2"));
    }

    #[test]
    fn verifies_hashes_written_by_argon2_0_5() {
        let hash = "$argon2id$v=19$m=19456,t=2,p=1$ZMRY1LPB1MtSnZUWXI64LQ$LXn662LYRAXhKw8cxWFvGdKa8ZH/Mp+qOaxRG60cFXY";
        assert!(verify_password(hash, "correct horse battery staple").unwrap());
        assert!(!verify_password(hash, "wrong password").unwrap());
    }

    #[test]
    fn a_bcrypt_hash_is_not_a_password_hash_any_more() {
        let hash = "$2b$10$abcdefghijklmnopqrstuuRAWsEpyC2y0P6dgnXBvlnTK8ADgdSU.";
        assert!(matches!(
            verify_password(hash, "legacy password"),
            Err(AppError::Config(_))
        ));
    }

    fn store_with_account() -> (tempfile::TempDir, AccountStore) {
        let dir = tempfile::tempdir().unwrap();
        let store = AccountStore::new(dir.path().canonicalize().unwrap().join("pwd"));
        store
            .set_account("operator", "correct horse battery")
            .unwrap();
        (dir, store)
    }

    #[test]
    fn a_wrong_username_fails_even_with_the_right_password() {
        let (_dir, store) = store_with_account();
        assert!(store.verify("operator", "correct horse battery").unwrap());
        assert!(!store.verify("someone", "correct horse battery").unwrap());
    }

    #[test]
    fn an_unknown_username_is_refused_against_a_stand_in_hash() {
        let (_dir, store) = store_with_account();
        store
            .store(&[Account {
                username: "operator".to_string(),
                password: "not a password hash".to_string(),
                role: Role::Admin,
                totp: None,
                preferences: Preferences::default(),
            }])
            .unwrap();
        // An unusable stored hash is an error for its own account only.
        assert!(store.verify("operator", "anything at all").is_err());
        assert!(!store.verify("someone", "anything at all").unwrap());
    }

    fn totp_with(hashes: Vec<String>) -> TotpConfig {
        TotpConfig {
            secret: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ".to_string(),
            backup_codes: hashes,
            enrolled_at: 1_767_225_600,
        }
    }

    #[test]
    fn account_file_without_totp_still_loads() {
        // The on-disk format predating two-factor support.
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().canonicalize().unwrap().join("pwd");
        fs::write(
            &path,
            br#"{"username":"admin","password":"$argon2id$v=19$x"}"#,
        )
        .unwrap();

        let account = AccountStore::new(path).find("admin").unwrap().unwrap();
        assert_eq!(account.username, "admin");
        assert!(account.totp.is_none());
        // The only account of that era could do everything.
        assert_eq!(account.role, Role::Admin);
    }

    #[test]
    fn enrolment_survives_a_password_change() {
        // Otherwise changing the password would silently drop the second
        // factor, which is the opposite of what the user intends.
        let (_dir, store) = store_with_account();
        store.set_totp("operator", totp_with(vec![])).unwrap();

        store
            .set_password("operator", "a different password")
            .unwrap();

        assert!(store.totp_enabled("operator").unwrap());
        assert!(store.verify("operator", "a different password").unwrap());
    }

    #[test]
    fn a_second_account_does_not_inherit_enrolment() {
        let (_dir, store) = store_with_account();
        store.set_totp("operator", totp_with(vec![])).unwrap();

        store
            .create_user("someone-else", "correct horse battery", Role::Viewer)
            .unwrap();

        assert!(!store.totp_enabled("someone-else").unwrap());
        assert!(store.totp_enabled("operator").unwrap());
    }

    #[test]
    fn accounts_are_independent() {
        let (_dir, store) = store_with_account();
        store
            .create_user("watcher", "another long password", Role::Viewer)
            .unwrap();

        assert!(store.verify("watcher", "another long password").unwrap());
        assert!(!store.verify("watcher", "correct horse battery").unwrap());
        assert!(store.verify("operator", "correct horse battery").unwrap());
        assert_eq!(store.role_of("watcher").unwrap(), Some(Role::Viewer));
        assert_eq!(store.role_of("operator").unwrap(), Some(Role::Admin));
        assert_eq!(store.role_of("nobody").unwrap(), None);
        assert!(!store.verify("nobody", "correct horse battery").unwrap());
    }

    #[test]
    fn a_username_cannot_be_created_twice() {
        let (_dir, store) = store_with_account();
        assert!(matches!(
            store.create_user("operator", "correct horse battery", Role::Viewer),
            Err(AppError::Conflict(_))
        ));
        assert_eq!(store.role_of("operator").unwrap(), Some(Role::Admin));
    }

    #[test]
    fn the_last_admin_cannot_be_demoted_or_deleted() {
        let (_dir, store) = store_with_account();
        store
            .create_user("watcher", "another long password", Role::Viewer)
            .unwrap();

        assert!(matches!(
            store.set_role("operator", Role::Operator),
            Err(AppError::Conflict(_))
        ));
        assert!(matches!(
            store.delete_user("operator"),
            Err(AppError::Conflict(_))
        ));
        assert_eq!(store.role_of("operator").unwrap(), Some(Role::Admin));

        store.set_role("watcher", Role::Admin).unwrap();
        store.set_role("operator", Role::Operator).unwrap();
        store.delete_user("operator").unwrap();
        assert_eq!(store.list().unwrap().len(), 1);
    }

    #[test]
    fn a_password_change_keeps_the_role() {
        let (_dir, store) = store_with_account();
        store
            .create_user("watcher", "another long password", Role::Viewer)
            .unwrap();
        store
            .set_password("watcher", "a new long password")
            .unwrap();
        assert_eq!(store.role_of("watcher").unwrap(), Some(Role::Viewer));
        assert!(store.verify("watcher", "a new long password").unwrap());
        assert!(store.set_password("nobody", "a new long password").is_err());
    }

    #[test]
    fn only_an_admins_enrolment_counts_for_ssh() {
        let (_dir, store) = store_with_account();
        store
            .create_user("watcher", "another long password", Role::Viewer)
            .unwrap();
        store.set_totp("watcher", totp_with(vec![])).unwrap();
        assert!(!store.admin_totp_enabled().unwrap());
        store.set_totp("operator", totp_with(vec![])).unwrap();
        assert!(store.admin_totp_enabled().unwrap());
    }

    #[test]
    fn totp_config_is_scoped_to_the_stored_username() {
        let (_dir, store) = store_with_account();
        store.set_totp("operator", totp_with(vec![])).unwrap();

        assert!(store.totp_config("operator").unwrap().is_some());
        assert!(store.totp_config("intruder").unwrap().is_none());
        assert!(store.set_totp("intruder", totp_with(vec![])).is_err());
    }

    #[test]
    fn clearing_totp_leaves_the_password_intact() {
        let (_dir, store) = store_with_account();
        store.set_totp("operator", totp_with(vec![])).unwrap();

        store.clear_totp("operator").unwrap();

        assert!(!store.totp_enabled("operator").unwrap());
        assert!(store.verify("operator", "correct horse battery").unwrap());
    }

    #[test]
    fn backup_codes_are_single_use() {
        let (_dir, store) = store_with_account();
        let (codes, hashes) = generate_backup_codes();
        store.set_totp("operator", totp_with(hashes)).unwrap();

        assert!(store.consume_backup_code("operator", &codes[2]).unwrap());
        assert!(!store.consume_backup_code("operator", &codes[2]).unwrap());
        assert_eq!(
            store
                .totp_config("operator")
                .unwrap()
                .unwrap()
                .backup_codes
                .len(),
            BACKUP_CODE_COUNT - 1
        );
        // The others still work.
        assert!(store.consume_backup_code("operator", &codes[0]).unwrap());
    }

    #[test]
    fn backup_codes_tolerate_how_users_retype_them() {
        let (_dir, store) = store_with_account();
        let (codes, hashes) = generate_backup_codes();
        store.set_totp("operator", totp_with(hashes)).unwrap();

        let typed = codes[1].to_ascii_lowercase().replace('-', " ");
        assert!(store.consume_backup_code("operator", &typed).unwrap());
    }

    #[test]
    fn unknown_backup_codes_are_rejected() {
        let (_dir, store) = store_with_account();
        let (_codes, hashes) = generate_backup_codes();
        store.set_totp("operator", totp_with(hashes)).unwrap();

        for wrong in ["", "AAAAA-AAAAA", "not a code"] {
            assert!(!store.consume_backup_code("operator", wrong).unwrap());
        }
    }

    #[test]
    fn backup_codes_are_not_stored_in_the_clear() {
        let (_dir, store) = store_with_account();
        let (codes, hashes) = generate_backup_codes();
        store.set_totp("operator", totp_with(hashes)).unwrap();

        let on_disk = fs::read_to_string(&store.path).unwrap();
        for code in &codes {
            assert!(!on_disk.contains(code), "{code} leaked to disk");
            assert!(!on_disk.contains(&normalize_backup_code(code)));
        }
    }

    #[test]
    fn generated_backup_codes_are_distinct_and_well_formed() {
        let (codes, hashes) = generate_backup_codes();
        assert_eq!(codes.len(), BACKUP_CODE_COUNT);
        assert_eq!(hashes.len(), BACKUP_CODE_COUNT);

        let unique: std::collections::BTreeSet<_> = codes.iter().collect();
        assert_eq!(unique.len(), BACKUP_CODE_COUNT);

        for code in &codes {
            assert_eq!(code.len(), BACKUP_CODE_LEN + 1, "expected grouped {code}");
            assert!(
                normalize_backup_code(code)
                    .bytes()
                    .all(|b| BACKUP_CODE_ALPHABET.contains(&b)),
                "unexpected character in {code}"
            );
        }
    }

    #[test]
    fn consuming_a_backup_code_without_enrolment_is_not_an_error() {
        let (_dir, store) = store_with_account();
        assert!(
            !store
                .consume_backup_code("operator", "AAAAA-AAAAA")
                .unwrap()
        );
    }

    #[test]
    fn legacy_default_seed_allows_admin_admin() {
        let dir = tempfile::tempdir().unwrap();
        let store = AccountStore::new(dir.path().canonicalize().unwrap().join("pwd"));

        assert!(store.seed_legacy_default_account().unwrap());
        assert!(!store.seed_legacy_default_account().unwrap());
        assert!(store.verify("admin", "admin").unwrap());
        assert!(!store.verify("admin", "wrong").unwrap());
    }

    #[test]
    fn preferences_belong_to_their_account_and_survive_a_password_change() {
        let dir = tempfile::tempdir().unwrap();
        let store = AccountStore::new(dir.path().join("pwd"));
        store.set_account("owner", "correct horse battery").unwrap();
        store
            .create_user("watcher", "correct horse battery", Role::Viewer)
            .unwrap();
        let german = Preferences {
            language: Some("de".into()),
            ..Default::default()
        };
        store.set_preferences("owner", german.clone()).unwrap();

        assert_eq!(store.preferences("owner").unwrap(), german);
        assert!(store.preferences("watcher").unwrap().is_empty());
        store
            .set_password("owner", "another long password")
            .unwrap();
        assert_eq!(store.preferences("owner").unwrap(), german);
        let bad = Preferences {
            layout_mode: Some("wide".into()),
            ..Default::default()
        };
        assert!(store.set_preferences("owner", bad).is_err());
        assert_eq!(store.preferences("owner").unwrap(), german);
    }
}
