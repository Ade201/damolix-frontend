"use strict";

const {
  defaultActionForPlatform,
  isSupportedActionForPlatform,
  isSupportedPlatform,
  normalizePlatformKey,
} = require("./platforms");
const { detectCurrencyFromCountry } = require("./geoCatalog");

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value, { trim = true, defaultValue = "" } = {}) {
  if (value === undefined || value === null) return defaultValue;
  const result = String(value);
  return trim ? result.trim() : result;
}

function asNullableString(value) {
  const result = asString(value);
  return result ? result : null;
}

function asBoolean(value, defaultValue = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "off"].includes(normalized)) return false;
  }
  if (typeof value === "number") return value !== 0;
  return defaultValue;
}

function asInteger(value, defaultValue = 0) {
  const result = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(result) ? result : defaultValue;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asCountryCode(value) {
  const normalized = asString(value).toUpperCase();
  return /^[A-Z]{2}$/.test(normalized) ? normalized : "";
}

function result(ok, data, errors = []) {
  return { ok, data, errors };
}

function ensureObject(payload, entityName) {
  if (!isObject(payload)) {
    return result(false, null, [`${entityName} payload must be an object.`]);
  }

  return result(true, payload);
}

function normalizeStep(step, index) {
  const payload = isObject(step) ? step : {};
  const platform = normalizePlatformKey(asString(payload.platform || "linkedin"));
  const actionType = asString(payload.action_type || payload.step_type || defaultActionForPlatform(platform, index + 1));
  const message = asNullableString(payload.message);
  const delayValue = asInteger(payload.delay_value ?? payload.delay ?? 0, 0);

  return {
    step_order: asInteger(payload.step_order ?? index + 1, index + 1),
    action_type: actionType,
    platform,
    message,
    delay_value: Math.max(0, delayValue),
    use_ai_variation: asBoolean(payload.use_ai_variation ?? payload.useAiVariation, false),
    use_intent_opener: asBoolean(payload.use_intent_opener ?? payload.useIntentOpener, false),
    include_connection_note: asBoolean(
      payload.include_connection_note ?? payload.includeConnectionNote,
      false,
    ),
    connection_note: asNullableString(payload.connection_note ?? payload.connectionNote),
  };
}

function validateCampaignInput(payload) {
  const shape = ensureObject(payload, "Campaign");
  if (!shape.ok) return shape;

  const name = asString(shape.data.name);
  const platform = normalizePlatformKey(asString(shape.data.platform || "linkedin"));
  const status = asString(shape.data.status || "draft").toLowerCase();
  const description = asNullableString(shape.data.description);
  const stepsInput = asArray(shape.data.steps);
  const firstMessage = asNullableString(shape.data.message);
  const firstDelay = asInteger(shape.data.delay ?? 0, 0);

  const steps = stepsInput.length
    ? stepsInput.map((step, index) => normalizeStep(step, index))
    : [normalizeStep({ message: firstMessage, delay_value: firstDelay, platform }, 0)];

  const errors = [];

  if (!name) errors.push("Campaign name is required.");
  if (!isSupportedPlatform(platform)) {
    errors.push("Campaign platform is not supported.");
  }
  if (!["draft", "active", "paused"].includes(status)) {
    errors.push("Campaign status must be draft, active, or paused.");
  }

  if (!steps.length) errors.push("At least one campaign step is required.");

  steps.forEach((step, index) => {
    if (!step.action_type) {
      errors.push(`Step ${index + 1} requires an action type.`);
    }
    if (!isSupportedPlatform(step.platform)) {
      errors.push(`Step ${index + 1} uses an unsupported platform.`);
    }
    if (!isSupportedActionForPlatform(step.platform, step.action_type)) {
      errors.push(`Step ${index + 1} action is not supported for ${step.platform}.`);
    }
    if (step.message === null && step.action_type !== "wait") {
      errors.push(`Step ${index + 1} requires a message.`);
    }
  });

  return errors.length
    ? result(false, null, errors)
    : result(true, {
        name,
        platform,
        status,
        description,
        working_hours_only: asBoolean(shape.data.working_hours_only, true),
        steps,
      });
}

function validateCampaignStatusInput(payload) {
  const shape = ensureObject(payload, "Campaign status");
  if (!shape.ok) return shape;

  const status = asString(shape.data.status).toLowerCase();
  if (!["active", "paused", "draft"].includes(status)) {
    return result(false, null, ["Status must be active, paused, or draft."]);
  }

  return result(true, { status });
}

function validateLeadUpdateInput(payload) {
  const shape = ensureObject(payload, "Lead");
  if (!shape.ok) return shape;

  const data = {
    first_name: asNullableString(shape.data.first_name),
    last_name: asNullableString(shape.data.last_name),
    email: asNullableString(shape.data.email),
    title: asNullableString(shape.data.title),
    profile_url: asNullableString(shape.data.profile_url || shape.data.linkedin_url),
    platform: asNullableString(shape.data.platform),
    location: asNullableString(shape.data.location),
    industry: asNullableString(shape.data.industry),
    replied: asBoolean(shape.data.replied, false),
    ignored: asBoolean(shape.data.ignored, false),
    intent: asNullableString(shape.data.intent),
    score: Number.isFinite(Number(shape.data.score)) ? Number(shape.data.score) : null,
    stage: asNullableString(shape.data.stage),
    last_activity: asNullableString(shape.data.last_activity),
    phone: asNullableString(shape.data.phone),
    company: asNullableString(shape.data.company),
    campaign_id:
      shape.data.campaign_id === "" || shape.data.campaign_id === null || shape.data.campaign_id === undefined
        ? null
        : asInteger(shape.data.campaign_id),
  };

  const hasEditableField = [
    "first_name",
    "last_name",
    "email",
    "title",
    "profile_url",
    "linkedin_url",
    "platform",
    "location",
    "industry",
    "replied",
    "ignored",
    "intent",
    "score",
    "stage",
    "last_activity",
    "phone",
    "company",
    "campaign_id",
  ].some((field) => Object.prototype.hasOwnProperty.call(shape.data, field));

  if (!hasEditableField) {
    return result(false, null, ["Lead updates must include at least one editable field."]);
  }

  return result(true, data);
}

function validateLeadSearchSaveInput(payload) {
  const shape = ensureObject(payload, "Lead search");
  if (!shape.ok) return shape;

  const name = asString(shape.data.name);
  const filters = {
    query: asNullableString(shape.data.query),
    company: asNullableString(shape.data.company),
    title: asNullableString(shape.data.title),
    platform: asNullableString(shape.data.platform),
    location: asNullableString(shape.data.location),
    industry: asNullableString(shape.data.industry),
    intent: asNullableString(shape.data.intent),
    source_filename: asNullableString(shape.data.source_filename || shape.data.sourceFilename),
    recent_import: asBoolean(shape.data.recent_import ?? shape.data.recentImportOnly, false),
  };

  if (!name) {
    return result(false, null, ["Search name is required."]);
  }

  return result(true, { name, filters });
}

function validateAttachLeadsInput(payload) {
  const shape = ensureObject(payload, "Attach leads");
  if (!shape.ok) return shape;

  const leadIds = asArray(shape.data.leadIds || shape.data.lead_ids)
    .map((value) => asInteger(value))
    .filter((value) => value > 0);

  if (!leadIds.length) {
    return result(false, null, ["At least one lead ID is required."]);
  }

  return result(true, { leadIds });
}

function validateImportPayload(payload) {
  const shape = ensureObject(payload, "Import");
  if (!shape.ok) return shape;

  return result(true, {
    campaignId:
      shape.data.campaignId === "" || shape.data.campaignId === undefined || shape.data.campaignId === null
        ? null
        : asInteger(shape.data.campaignId),
    mapping: isObject(shape.data.mapping) ? shape.data.mapping : {},
  });
}

function validateSignupInput(payload) {
  const shape = ensureObject(payload, "Signup");
  if (!shape.ok) return shape;

  const name = asString(shape.data.name);
  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  const phone = asNullableString(shape.data.phone);
  const phone_country_code = asString(shape.data.phone_country_code || shape.data.phoneCountryCode).trim();
  const country = asCountryCode(shape.data.country);
  const billing_country = asCountryCode(shape.data.billing_country || shape.data.billingCountry || country);
  const password = asString(shape.data.password, { trim: false });
  const accepted_terms = asBoolean(shape.data.accepted_terms ?? shape.data.acceptedTerms, false);
  const accepted_privacy = asBoolean(shape.data.accepted_privacy ?? shape.data.acceptedPrivacy, false);
  const errors = [];

  if (!name) errors.push("Name is required.");
  if (!email) errors.push("Email is required.");
  if (!country) errors.push("Country is required.");
  if (!billing_country) errors.push("Billing country is required.");
  if (phone && !phone_country_code) errors.push("Country code is required when a phone number is provided.");
  if (!password || password.length < 8) errors.push("Password must be at least 8 characters.");
  if (!accepted_terms) errors.push("Terms acceptance is required.");
  if (!accepted_privacy) errors.push("Privacy policy acceptance is required.");

  return errors.length
    ? result(false, null, errors)
    : result(true, {
        name,
        email,
        phone,
        phone_country_code,
        country,
        billing_country,
        currency_preference: detectCurrencyFromCountry(billing_country || country, "USD"),
        password,
        accepted_terms,
        accepted_privacy,
      });
}

function validateLoginInput(payload) {
  const shape = ensureObject(payload, "Login");
  if (!shape.ok) return shape;

  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  const password = asString(shape.data.password, { trim: false });
  const errors = [];

  if (!email) errors.push("Email is required.");
  if (!password) errors.push("Password is required.");

  return errors.length ? result(false, null, errors) : result(true, { email, password });
}

function validateVerificationInput(payload) {
  const shape = ensureObject(payload, "Verification");
  if (!shape.ok) return shape;

  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  const phone = asNullableString(shape.data.phone);
  const code = asString(shape.data.code);
  const errors = [];

  if (!email && !phone) errors.push("Email or phone is required.");
  if (!code) errors.push("Verification code is required.");

  return errors.length ? result(false, null, errors) : result(true, { email, phone, code });
}

function validateForgotPasswordInput(payload) {
  const shape = ensureObject(payload, "Forgot password");
  if (!shape.ok) return shape;

  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  if (!email) {
    return result(false, null, ["Email is required."]);
  }

  return result(true, { email });
}

function validateResetPasswordInput(payload) {
  const shape = ensureObject(payload, "Reset password");
  if (!shape.ok) return shape;

  const token = asString(shape.data.token);
  const password = asString(shape.data.password, { trim: false });
  const errors = [];

  if (!token) errors.push("Reset token is required.");
  if (!password || password.length < 8) errors.push("Password must be at least 8 characters.");

  return errors.length ? result(false, null, errors) : result(true, { token, password });
}

function validateOnboardingInput(payload) {
  const shape = ensureObject(payload, "Onboarding");
  if (!shape.ok) return shape;

  const account_type = asString(shape.data.account_type).toLowerCase();
  const primary_use_case = asString(shape.data.primary_use_case);
  const preferred_channels = asArray(shape.data.preferred_channels).map((value) => asString(value)).filter(Boolean);
  const country = asCountryCode(shape.data.country);
  const billing_country = asCountryCode(shape.data.billing_country || shape.data.billingCountry || country);
  const phone_country_code = asString(shape.data.phone_country_code || shape.data.phoneCountryCode).trim();
  const currency_preference = asString(
    shape.data.currency_preference || detectCurrencyFromCountry(billing_country || country, "USD"),
  ).toUpperCase();
  const trial_choice = asString(shape.data.trial_choice);
  const workspace_name = asNullableString(shape.data.workspace_name);
  const errors = [];

  if (!["individual", "agency"].includes(account_type)) {
    errors.push("Account type must be individual or agency.");
  }
  if (!country) errors.push("Country is required.");
  if (!billing_country) errors.push("Billing country is required.");
  if (!primary_use_case) errors.push("Primary use case is required.");
  if (!preferred_channels.length) errors.push("Select at least one preferred channel.");
  if (!trial_choice) errors.push("Trial choice is required.");
  if (account_type === "agency" && !workspace_name) errors.push("Workspace name is required for agency accounts.");

  return errors.length
    ? result(false, null, errors)
    : result(true, {
        account_type,
        primary_use_case,
        preferred_channels,
        country,
        billing_country,
        phone_country_code,
        currency_preference,
        trial_choice,
        workspace_name,
      });
}

function validateWorkspaceCreateInput(payload) {
  const shape = ensureObject(payload, "Workspace");
  if (!shape.ok) return shape;

  const name = asString(shape.data.name || shape.data.workspace_name);
  const account_type = asString(shape.data.account_type || "individual").toLowerCase();
  const currency_preference = asString(shape.data.currency_preference || "USD").toUpperCase();
  const errors = [];

  if (!name) errors.push("Workspace name is required.");
  if (!["individual", "agency"].includes(account_type)) errors.push("Workspace account type must be individual or agency.");

  return errors.length ? result(false, null, errors) : result(true, { name, account_type, currency_preference });
}

function validateWorkspaceInviteInput(payload) {
  const shape = ensureObject(payload, "Workspace invite");
  if (!shape.ok) return shape;

  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  const role = asString(shape.data.role || "member").toLowerCase();
  const errors = [];

  if (!email) errors.push("Invite email is required.");
  if (!["owner", "admin", "manager", "member", "viewer"].includes(role)) errors.push("Invalid workspace role.");

  return errors.length ? result(false, null, errors) : result(true, { email, role });
}

function validateWorkspaceClientInput(payload) {
  const shape = ensureObject(payload, "Workspace client");
  if (!shape.ok) return shape;

  const name = asString(shape.data.name);
  const primary_contact_email = asNullableString(shape.data.primary_contact_email)?.toLowerCase() || null;
  if (!name) {
    return result(false, null, ["Client name is required."]);
  }
  return result(true, { name, primary_contact_email });
}

function validatePaymentMethodInput(payload) {
  const shape = ensureObject(payload, "Payment method");
  if (!shape.ok) return shape;

  const provider = asString(shape.data.provider || "stripe").toLowerCase();
  const type = asString(shape.data.type || "card").toLowerCase();
  const brand = asNullableString(shape.data.brand)?.toLowerCase() || null;
  const last4 = asString(shape.data.last4);
  const exp_month = asInteger(shape.data.exp_month ?? shape.data.expMonth, 0);
  const exp_year = asInteger(shape.data.exp_year ?? shape.data.expYear, 0);
  const holder_name = asNullableString(shape.data.holder_name ?? shape.data.holderName);
  const email = asNullableString(shape.data.email)?.toLowerCase() || null;
  const errors = [];

  if (!["stripe", "manual"].includes(provider)) errors.push("Unsupported billing provider.");
  if (!["card", "google_pay"].includes(type)) errors.push("Payment type must be card or google_pay.");
  if (!/^\d{4}$/.test(last4)) errors.push("last4 must be 4 digits.");
  if (type === "card" && (!exp_month || exp_month < 1 || exp_month > 12)) errors.push("exp_month must be between 1 and 12.");
  if (type === "card" && (!exp_year || exp_year < 2000)) errors.push("exp_year is invalid.");

  return errors.length
    ? result(false, null, errors)
    : result(true, {
        provider,
        type,
        brand,
        last4,
        exp_month: exp_month || null,
        exp_year: exp_year || null,
        holder_name,
        email,
      });
}

function validateBillingCheckoutInput(payload) {
  const shape = ensureObject(payload, "Billing checkout");
  if (!shape.ok) return shape;

  const plan_code = asString(shape.data.plan_code || shape.data.planCode).toLowerCase();
  const billing_cycle = asString(shape.data.billing_cycle || shape.data.billingCycle || "monthly").toLowerCase();
  const currency = asString(shape.data.currency || "USD").toUpperCase();
  const locale = asNullableString(shape.data.locale);
  const payment_method_id = shape.data.payment_method_id === null || shape.data.payment_method_id === undefined || shape.data.payment_method_id === ""
    ? null
    : asInteger(shape.data.payment_method_id);
  const errors = [];

  if (!["trial", "starter", "growth", "pro", "agency", "free_basic", "standard", "premium", "team_agency"].includes(plan_code)) {
    errors.push("Invalid billing plan.");
  }
  if (!["monthly", "yearly"].includes(billing_cycle)) errors.push("billing_cycle must be monthly or yearly.");
  if (!currency) errors.push("Currency is required.");

  return errors.length
    ? result(false, null, errors)
    : result(true, { plan_code, billing_cycle, currency, locale, payment_method_id });
}

function validateBillingCancelInput(payload) {
  const shape = ensureObject(payload || {}, "Billing cancel");
  if (!shape.ok) return shape;
  return result(true, {
    immediate: asBoolean(shape.data.immediate, false),
  });
}

function validateCurrencyPreferenceInput(payload) {
  const shape = ensureObject(payload, "Currency preference");
  if (!shape.ok) return shape;
  const currency = asString(shape.data.currency || shape.data.currency_preference).toUpperCase();
  if (!currency) return result(false, null, ["Currency is required."]);
  return result(true, { currency });
}

function validateAiSettingsInput(payload) {
  const shape = ensureObject(payload, "AI settings");
  if (!shape.ok) return shape;
  return result(true, {
    enabled: asBoolean(shape.data.enabled, true),
    require_human_approval: asBoolean(shape.data.require_human_approval ?? shape.data.requireHumanApproval, true),
    fallback_mode: asString(shape.data.fallback_mode || shape.data.fallbackMode || "heuristic"),
    max_requests_per_hour: asInteger(shape.data.max_requests_per_hour ?? shape.data.maxRequestsPerHour, 30, 1),
  });
}

function validateProfileSettingsInput(payload) {
  const shape = ensureObject(payload, "Profile settings");
  if (!shape.ok) return shape;
  return result(true, {
    name: asString(shape.data.name),
    phone: asNullableString(shape.data.phone),
    avatar_url: asNullableString(shape.data.avatar_url ?? shape.data.avatarUrl),
    language: asString(shape.data.language || "en").toLowerCase(),
    timezone: asNullableString(shape.data.timezone),
  });
}

function validateSecuritySettingsInput(payload) {
  const shape = ensureObject(payload, "Security settings");
  if (!shape.ok) return shape;
  return result(true, {
    current_password: asNullableString(shape.data.current_password),
    new_password: asNullableString(shape.data.new_password),
    session_timeout_minutes: asInteger(shape.data.session_timeout_minutes, 480),
    login_alerts: asBoolean(shape.data.login_alerts, true),
  });
}

function validateNotificationSettingsInput(payload) {
  const shape = ensureObject(payload, "Notification settings");
  if (!shape.ok) return shape;
  return result(true, {
    email: asBoolean(shape.data.email, true),
    product: asBoolean(shape.data.product, true),
    security: asBoolean(shape.data.security, true),
    billing: asBoolean(shape.data.billing, true),
    digest: asString(shape.data.digest || "daily").toLowerCase(),
  });
}

function validateUserPreferenceSettingsInput(payload) {
  const shape = ensureObject(payload, "User preferences");
  if (!shape.ok) return shape;
  const preferred_channels = asArray(shape.data.preferred_channels)
    .map((value) => asString(value).toLowerCase())
    .filter(Boolean);
  return result(true, {
    preferred_channels,
    language: asString(shape.data.language || "en").toLowerCase(),
    timezone: asNullableString(shape.data.timezone),
    appearance: {
      theme: asString(shape.data.appearance?.theme || shape.data.theme || "light").toLowerCase(),
      density: asString(shape.data.appearance?.density || shape.data.density || "comfortable").toLowerCase(),
      accent: asString(shape.data.appearance?.accent || shape.data.accent || "cyan").toLowerCase(),
    },
    platform_preferences: {
      default_platform: asString(shape.data.platform_preferences?.default_platform || shape.data.default_platform || "linkedin").toLowerCase(),
      auto_expand_details: asBoolean(
        shape.data.platform_preferences?.auto_expand_details ?? shape.data.auto_expand_details,
        true,
      ),
    },
  });
}

function validateApiKeyCreateInput(payload) {
  const shape = ensureObject(payload, "API key");
  if (!shape.ok) return shape;
  const label = asString(shape.data.label);
  if (!label) return result(false, null, ["API key label is required."]);
  return result(true, { label });
}

module.exports = {
  asArray,
  asBoolean,
  asInteger,
  asNullableString,
  asString,
  normalizeStep,
  validateAttachLeadsInput,
  validateCampaignInput,
  validateCampaignStatusInput,
  validateForgotPasswordInput,
  validateImportPayload,
  validateLoginInput,
  validateLeadUpdateInput,
  validateLeadSearchSaveInput,
  validateOnboardingInput,
  validateResetPasswordInput,
  validateSignupInput,
  validateVerificationInput,
  validateBillingCancelInput,
  validateBillingCheckoutInput,
  validateCurrencyPreferenceInput,
  validateAiSettingsInput,
  validateApiKeyCreateInput,
  validatePaymentMethodInput,
  validateNotificationSettingsInput,
  validateProfileSettingsInput,
  validateSecuritySettingsInput,
  validateUserPreferenceSettingsInput,
  validateWorkspaceClientInput,
  validateWorkspaceCreateInput,
  validateWorkspaceInviteInput,
};
