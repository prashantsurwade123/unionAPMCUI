module.exports = (roles) => roles.includes('APMC_Admin') &&
  !roles.some((role) => role === 'APMC_SPEC_Admin' || role === 'APMC_SPEC_ADMIN');
