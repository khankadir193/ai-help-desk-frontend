import { getErrorMessage } from '../../utils/errorHandler';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COMMON_PASSWORDS = new Set([
  '12345678',
  '123456789',
  '1234567890',
  '00000000',
  '11111111',
  '12341234',
  'password',
  'password1',
  'password123',
  'passw0rd',
  'p@ssword',
  'p@ssw0rd',
  'qwerty12',
  'qwerty123',
  'qwertyui',
  'qwertyuiop',
  'letmein1',
  'welcome1',
  'welcome123',
  'admin123',
  'admin1234',
  'administrator',
  'changeme',
  'iloveyou',
  'abc12345',
  'monkey12',
  'dragon12',
  'football',
  'baseball',
  'sunshine',
  'princess',
  'trustno1',
  'helpdesk',
  'helpdesk123',
]);

/**
 * Validates login form inputs
 * @param {Object} values - { email, password }
 * @returns {Object} Object containing error messages per field (empty if valid)
 */
export const validateLoginForm = ({ email, password }) => {
  const errors = {};

  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  } else if (trimmedEmail.length > 254) {
    errors.email = 'Email address must not exceed 254 characters.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length > 72) {
    errors.password = 'Password cannot exceed 72 characters.';
  }

  return errors;
};

/**
 * Validates registration form inputs consistent with backend constraints
 * @param {Object} values - { name, email, password }
 * @returns {Object} Object containing error messages per field (empty if valid)
 */
export const validateRegisterForm = ({ name, email, password }) => {
  const errors = {};

  const trimmedName = (name || '').trim();
  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Full name must not exceed 100 characters.';
  }

  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  } else if (trimmedEmail.length > 254) {
    errors.email = 'Email address must not exceed 254 characters.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (password.length > 72) {
    errors.password = 'Password must not exceed 72 characters.';
  }

  return errors;
};

/**
 * Validates the forgot-password email input.
 * @param {string} email
 * @returns {string|null}
 */
export const validateForgotPasswordEmail = (email) => {
  const trimmedEmail = (email || '').trim();
  if (!trimmedEmail) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmedEmail)) {
    return 'Please enter a valid email address.';
  }
  if (trimmedEmail.length > 254) {
    return 'Email address must not exceed 254 characters.';
  }
  return null;
};

/**
 * Validates the reset-password form inputs consistent with backend passwordPolicy.js.
 * @param {Object} values - { password, confirmPassword }
 * @returns {Object}
 */
export const validateResetPasswordForm = ({ password, confirmPassword }) => {
  const errors = {};

  if (!password) {
    errors.password = 'New password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (password.length > 72) {
    errors.password = 'Password must be at most 72 characters.';
  } else if (COMMON_PASSWORDS.has(password.trim().toLowerCase())) {
    errors.password = 'Please choose a stronger password; common passwords are not allowed.';
  } else if (/^(.)\1+$/.test(password)) {
    errors.password = 'Please choose a stronger password without repeating a single character.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.';
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
};

/**
 * Formats forgot/reset password API errors into user-friendly messages without
 * exposing raw HTTP status strings or HTML error payloads.
 * @param {Error|Object} error
 * @param {string} fallbackMessage
 * @returns {string}
 */
export const formatAuthFlowError = (error, fallbackMessage) => {
  const status = error?.status ?? error?.response?.status;
  if (error?.code === 'ERR_NETWORK' || (!error?.response && error?.request)) {
    return 'Unable to connect to the server. Please check your connection and try again.';
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.';
  }
  if (status === 429) {
    return (
      error?.response?.data?.message ||
      'Too many requests. Please wait a few minutes and try again.'
    );
  }
  if (typeof status === 'number' && status >= 500) {
    return 'Something went wrong on our end. Please try again in a moment.';
  }
  const msg = getErrorMessage(error);
  if (
    !msg ||
    /^request failed with status code/i.test(msg) ||
    msg.trim().startsWith('<')
  ) {
    return fallbackMessage;
  }
  return msg;
};
