export const MILLISECONDS_FOR_30_DAYS = 1000 * 60 * 60 * 24 * 30; 
export const MILLISECONDS_FOR_90_DAYS = 1000 * 60 * 60 * 24 * 90; 
export const MILLISECONDS_FOR_5_MINUTES = 1000 * 60 * 5; 
export const MAX_EMAIL_OTP_ATTEMPTS = 5;

export enum EmailOtpPurpose {
    VERIFY_EMAIL = 'VERIFY_EMAIL',
    RESET_PASSWORD = 'RESET_PASSWORD',
  }