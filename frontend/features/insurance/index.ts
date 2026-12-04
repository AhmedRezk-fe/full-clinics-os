// Insurance feature public API — other features import ONLY from here.
export { insuranceApi } from './api/insurance.api';
export { coverageSchema, eligibilityConfirmSchema, claimSchema, priorAuthDecideSchema } from './schemas/insurance.schema';
export type { CoverageForm, EligibilityConfirmForm, ClaimForm, PriorAuthDecideForm } from './schemas/insurance.schema';
export { insuranceAr, insuranceEn } from './i18n/insurance.i18n';
export {
  useCoverages, useCreateCoverage, useEligibility, useCreateEligibility, useConfirmEligibility,
  usePriorAuths, useCreatePriorAuth, useRequestPriorAuth, useDecidePriorAuth,
  useClaims, useClaim, useCreateClaim, useReadyClaim, useSubmitClaim, useAdjudicateClaim,
  useInsuranceDashboard,
} from './hooks/use-insurance';
export { InsuranceDashboardCards } from './components/InsuranceDashboardCards';
export { ClaimsList } from './components/ClaimsList';
export { EligibilityPanel } from './components/EligibilityPanel';
export type {
  PatientCoverage, EligibilityCheck, EligibilityStatus, PriorAuthorization, AuthStatus,
  InsuranceClaim, ClaimStatus, InsuranceDashboard,
} from './types/insurance.types';
