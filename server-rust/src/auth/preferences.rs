//! Display preferences of one account, kept on the device so they follow it
//! to any browser. They hold no secrets and change nothing on the device.

use serde::{Deserialize, Serialize};

use crate::{AppError, Result};

const MAX_ITEMS: usize = 16;

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Preferences {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub language: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub layout_mode: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub menu_display_mode: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub keyboard_led_status: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub menu_disabled_items: Option<Vec<String>>,
    /// `KeyboardEvent.code` of the key that starts a shortcut.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub leader_key: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub leader_key_enabled: Option<bool>,
    /// Layout language of the on-screen keyboard.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub keyboard_language: Option<String>,
    /// Windows or Mac keys of the English on-screen keyboard.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub keyboard_system: Option<String>,
}

fn plain(value: &str, max: usize, extra: &[char]) -> bool {
    !value.is_empty()
        && value.len() <= max
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || extra.contains(&c))
}

fn one_of(value: &Option<String>, allowed: &[&str], what: &str) -> Result<()> {
    match value {
        Some(value) if !allowed.contains(&value.as_str()) => {
            Err(AppError::BadRequest(format!("unknown {what}")))
        }
        _ => Ok(()),
    }
}

impl Preferences {
    pub fn is_empty(&self) -> bool {
        *self == Self::default()
    }

    /// Only short plain values are kept, so the file stays small and nothing
    /// odd reaches the page.
    pub fn validate(&self) -> Result<()> {
        if let Some(language) = &self.language
            && !plain(language, 16, &['-', '_'])
        {
            return Err(AppError::BadRequest("invalid language".to_string()));
        }
        one_of(&self.layout_mode, &["auto", "mobile"], "layout mode")?;
        one_of(
            &self.menu_display_mode,
            &["off", "auto", "always"],
            "menu mode",
        )?;
        if let Some(items) = &self.menu_disabled_items
            && (items.len() > MAX_ITEMS || !items.iter().all(|item| plain(item, 24, &[])))
        {
            return Err(AppError::BadRequest("invalid menu items".to_string()));
        }
        if let Some(key) = &self.leader_key
            && !plain(key, 24, &[])
        {
            return Err(AppError::BadRequest("invalid leader key".to_string()));
        }
        one_of(
            &self.keyboard_language,
            &["en", "fr", "de", "es", "it", "ru", "ko", "ja"],
            "keyboard language",
        )?;
        one_of(&self.keyboard_system, &["win", "mac"], "keyboard system")?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_values_are_accepted() {
        let prefs = Preferences {
            language: Some("pt_br".into()),
            layout_mode: Some("mobile".into()),
            menu_display_mode: Some("always".into()),
            keyboard_led_status: Some(false),
            menu_disabled_items: Some(vec!["wol".into(), "power".into()]),
            leader_key: Some("ControlRight".into()),
            leader_key_enabled: Some(true),
            keyboard_language: Some("de".into()),
            keyboard_system: Some("mac".into()),
        };
        assert!(prefs.validate().is_ok());
        assert!(Preferences::default().validate().is_ok());
    }

    #[test]
    fn odd_values_are_refused() {
        for prefs in [
            Preferences {
                language: Some("<script>".into()),
                ..Default::default()
            },
            Preferences {
                language: Some("x".repeat(40)),
                ..Default::default()
            },
            Preferences {
                layout_mode: Some("wide".into()),
                ..Default::default()
            },
            Preferences {
                menu_display_mode: Some("never".into()),
                ..Default::default()
            },
            Preferences {
                menu_disabled_items: Some(vec!["a".into(); 40]),
                ..Default::default()
            },
            Preferences {
                menu_disabled_items: Some(vec!["../x".into()]),
                ..Default::default()
            },
            Preferences {
                leader_key: Some("Control Right".into()),
                ..Default::default()
            },
            Preferences {
                leader_key: Some(String::new()),
                ..Default::default()
            },
            Preferences {
                keyboard_language: Some("xx".into()),
                ..Default::default()
            },
            Preferences {
                keyboard_system: Some("linux".into()),
                ..Default::default()
            },
        ] {
            assert!(prefs.validate().is_err(), "{prefs:?}");
        }
    }

    #[test]
    fn an_empty_set_is_left_out_of_the_account_file() {
        assert_eq!(
            serde_json::to_string(&Preferences::default()).unwrap(),
            "{}"
        );
        let back: Preferences = serde_json::from_str(r#"{"language":"de","other":1}"#).unwrap();
        assert_eq!(back.language.as_deref(), Some("de"));
    }
}
