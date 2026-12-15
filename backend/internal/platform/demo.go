package platform

// Demo accounts let judges and visitors try Lumify without signing up. Their
// data is reseeded daily, so password changes and deletion are refused.
const (
	DemoUserID        = "6c0f2a4e-8d1b-4b7a-9e3c-2f5a7d9b1c01"
	DemoGuardianID    = "6c0f2a4e-8d1b-4b7a-9e3c-2f5a7d9b1c02"
	DemoUserEmail     = "nadia@lumify.id"
	DemoGuardianEmail = "ratna@lumify.id"
	DemoPassword      = "LumifyDemo2027"
)

// IsDemoAccount reports whether an owner is one of the shared demo accounts.
func IsDemoAccount(owner string) bool {
	return owner == DemoUserID || owner == DemoGuardianID
}

// DemoLocked is the error returned when a demo account tries a change that
// would break the shared demo for others.
func DemoLocked() error {
	return Fail(403, "demo_account", "This is a shared demo account, so this change is turned off.")
}
