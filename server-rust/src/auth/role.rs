use serde::{Deserialize, Serialize};

/// What an account may do. Each role includes everything the previous one can.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    /// Watches the console; input is dropped.
    Viewer,
    /// Uses the target machine: input, power, attaching images.
    Operator,
    /// Changes the device and manages accounts.
    Admin,
}

impl Role {
    pub fn parse(value: &str) -> Option<Self> {
        match value {
            "viewer" => Some(Self::Viewer),
            "operator" => Some(Self::Operator),
            "admin" => Some(Self::Admin),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Viewer => "viewer",
            Self::Operator => "operator",
            Self::Admin => "admin",
        }
    }

    /// Used by serde for files written before roles existed: that account was
    /// the only one and could do everything.
    pub fn admin() -> Self {
        Self::Admin
    }

    /// Whether this role may type, click and paste on the target.
    pub fn can_control(self) -> bool {
        self >= Self::Operator
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roles_are_ordered_by_privilege() {
        assert!(Role::Viewer < Role::Operator);
        assert!(Role::Operator < Role::Admin);
        assert!(!Role::Viewer.can_control());
        assert!(Role::Operator.can_control());
        assert!(Role::Admin.can_control());
    }

    #[test]
    fn names_round_trip() {
        for role in [Role::Viewer, Role::Operator, Role::Admin] {
            assert_eq!(Role::parse(role.as_str()), Some(role));
        }
        assert_eq!(Role::parse("root"), None);
        assert_eq!(Role::parse("Admin"), None);
    }
}
