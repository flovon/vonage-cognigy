"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onIdentityInsightsError = exports.onIdentityInsightsSuccess = exports.identityInsightsNode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
const jwtHelper_1 = require("../helpers/jwtHelper");
exports.identityInsightsNode = (0, extension_tools_1.createNodeDescriptor)({
    type: "identityInsights",
    defaultLabel: "Identity Insights",
    summary: "Request real-time identity insights for a phone number via Vonage Identity Insights API",
    appearance: { color: "#1f3c88" },
    tags: ["vonage", "identity", "insights"],
    dependencies: { children: ["onIdentityInsightsSuccess", "onIdentityInsightsError"] },
    fields: [
        // ── Connection ──────────────────────────────────────────────────────────
        {
            key: "connection",
            label: "Vonage JWT Connection",
            type: "connection",
            params: { connectionType: "vonageJWT", required: true }
        },
        // ── Phone number ────────────────────────────────────────────────────────
        {
            key: "phoneNumber",
            label: "Phone Number (E.164)",
            description: "Phone number to query, e.g. 14040000000. Leading + is optional; do not use 00.",
            type: "cognigyText",
            defaultValue: "",
            params: { required: true }
        },
        // ── Purpose ─────────────────────────────────────────────────────────────
        {
            key: "purpose",
            label: "Purpose",
            description: "Required only for Network Registry insights.",
            type: "cognigyText",
            defaultValue: "FraudPreventionAndDetection"
        },
        // ── API region ──────────────────────────────────────────────────────────
        {
            key: "apiRegion",
            label: "API Region",
            type: "select",
            defaultValue: "eu",
            params: {
                required: true,
                options: [
                    { label: "EU (api-eu.vonage.com)", value: "eu" },
                    { label: "US (api-us.vonage.com)", value: "us" }
                ]
            }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 1 — Format
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "formatEnable",
            label: "Enable Format Insight",
            description: "Validates number format and returns country, timezone, national/international format.",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 2 — Original Carrier
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "originalCarrierEnable",
            label: "Enable Original Carrier Insight",
            description: "Returns the carrier the number was originally assigned to (based on numbering plan).",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 3 — Current Carrier
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "currentCarrierEnable",
            label: "Enable Current Carrier Insight",
            description: "Returns the carrier the number is currently assigned to (mobile only).",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 4 — SIM Swap
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "simSwapEnable",
            label: "Enable SIM Swap Insight",
            description: "Detects recent SIM card swaps — a potential account takeover signal.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "simSwapPeriod",
            label: "Period (hours)",
            description: "Time window to check for a SIM swap. Range: 1–2400 hours. Default: 240.",
            type: "number",
            defaultValue: 240,
            params: { min: 1, max: 2400 },
            condition: { key: "simSwapEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 5 — Subscriber Match
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "subscriberMatchEnable",
            label: "Enable Subscriber Match Insight",
            description: "Matches subscriber identity attributes against operator records. At least one attribute is required.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "smIdDocument",
            label: "ID Document Number",
            description: "Official identity document number (may be required by some operators).",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smGivenName",
            label: "Given Name",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smFamilyName",
            label: "Family Name",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smBirthdate",
            label: "Birthdate (YYYY-MM-DD)",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smStreetName",
            label: "Street Name",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smStreetNumber",
            label: "Street Number",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smPostalCode",
            label: "Postal Code",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smLocality",
            label: "Locality / City",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smRegion",
            label: "Region / State",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smCountry",
            label: "Country (ISO 3166-1 alpha-2)",
            description: "Two-letter country code, e.g. DE, US, GB.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        {
            key: "smHouseNumberExtension",
            label: "House Number Extension",
            description: "Apartment number or other secondary identifier.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberMatchEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 6 — Number Recycling
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "numberRecyclingEnable",
            label: "Enable Number Recycling Insight",
            description: "Checks whether the number has changed ownership since a given date. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "numberRecyclingDate",
            label: "Check From Date (YYYY-MM-DD)",
            description: "Date from which to check for ownership change.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "numberRecyclingEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 7 — Location Verification  (Developer Preview)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "locationVerificationEnable",
            label: "Enable Location Verification Insight",
            description: "Verifies whether the device is within a specified circular area. Developer Preview.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "locationRadius",
            label: "Radius (meters)",
            description: "Expected accuracy radius in meters. Range: 2000–200000.",
            type: "number",
            defaultValue: 3000,
            params: { min: 2000, max: 200000 },
            condition: { key: "locationVerificationEnable", value: true }
        },
        {
            key: "locationLatitude",
            label: "Center Latitude",
            description: "Latitude in decimal degrees (WGS 84). Range: -90 to 90.",
            type: "number",
            defaultValue: 52.52,
            params: { min: -90, max: 90 },
            condition: { key: "locationVerificationEnable", value: true }
        },
        {
            key: "locationLongitude",
            label: "Center Longitude",
            description: "Longitude in decimal degrees (WGS 84). Range: -180 to 180.",
            type: "number",
            defaultValue: 13.405,
            params: { min: -180, max: 180 },
            condition: { key: "locationVerificationEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 8 — Roaming  (Developer Preview)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "roamingEnable",
            label: "Enable Roaming Insight",
            description: "Returns roaming status and country for the device. Developer Preview.",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 9 — Reachability  (Developer Preview)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "reachabilityEnable",
            label: "Enable Reachability Insight",
            description: "Returns whether the device is currently reachable via DATA or SMS. Developer Preview.",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 10 — Device Swap  (Alpha)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "deviceSwapEnable",
            label: "Enable Device Swap Insight",
            description: "Detects recent physical device swaps — a potential account takeover signal. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "deviceSwapPeriod",
            label: "Period (hours)",
            description: "Time window to check for a device swap. Range: 1–2400 hours. Default: 240.",
            type: "number",
            defaultValue: 240,
            params: { min: 1, max: 2400 },
            condition: { key: "deviceSwapEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 11 — Age Verification  (Alpha)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "ageVerificationEnable",
            label: "Enable Age Verification Insight",
            description: "Checks whether the subscriber meets a minimum age threshold. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "ageThreshold",
            label: "Age Threshold",
            description: "Minimum age to verify (0–120). Default: 18.",
            type: "number",
            defaultValue: 18,
            params: { min: 0, max: 120 },
            condition: { key: "ageVerificationEnable", value: true }
        },
        {
            key: "ageVerGivenName",
            label: "Given Name",
            description: "Required by some operators for age verification.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "ageVerificationEnable", value: true }
        },
        {
            key: "ageVerFamilyName",
            label: "Family Name",
            description: "Required by some operators for age verification.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "ageVerificationEnable", value: true }
        },
        {
            key: "ageVerIncludeContentLock",
            label: "Include Content Lock",
            description: "If enabled, the response includes whether the subscription has a content lock.",
            type: "toggle",
            defaultValue: false,
            condition: { key: "ageVerificationEnable", value: true }
        },
        {
            key: "ageVerIncludeParentalControl",
            label: "Include Parental Control",
            description: "If enabled, the response includes whether parental control is active.",
            type: "toggle",
            defaultValue: false,
            condition: { key: "ageVerificationEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 12 — Subscriber Tenure  (Alpha)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "subscriberTenureEnable",
            label: "Enable Subscriber Tenure Insight",
            description: "Confirms continuous tenure of the subscriber since a given date. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        {
            key: "subscriberTenureDate",
            label: "Tenure From Date (YYYY-MM-DD)",
            description: "Date from which continuous tenure must be confirmed.",
            type: "cognigyText",
            defaultValue: "",
            condition: { key: "subscriberTenureEnable", value: true }
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 13 — Scam Signal  (Alpha)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "scamSignalEnable",
            label: "Enable Scam Signal Insight",
            description: "Estimates potential fraud using real-time telephony context. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        // ════════════════════════════════════════════════════════════════════════
        // INSIGHT 14 — Advisor  (Alpha)
        // ════════════════════════════════════════════════════════════════════════
        {
            key: "advisorEnable",
            label: "Enable Advisor Insight",
            description: "AI-based risk evaluation across multiple fraud models. Alpha.",
            type: "toggle",
            defaultValue: false
        },
        // ── Storage ─────────────────────────────────────────────────────────────
        {
            key: "storeLocation",
            type: "select",
            label: "Store Result In",
            defaultValue: "input",
            params: {
                options: [
                    { label: "Input", value: "input" },
                    { label: "Context", value: "context" }
                ],
                required: true
            }
        },
        {
            key: "inputKey",
            type: "cognigyText",
            label: "Input Key",
            defaultValue: "vonage",
            condition: { key: "storeLocation", value: "input" }
        },
        {
            key: "contextKey",
            type: "cognigyText",
            label: "Context Key",
            defaultValue: "vonage",
            condition: { key: "storeLocation", value: "context" }
        }
    ],
    sections: [
        {
            key: "requestSection",
            label: "Request",
            defaultCollapsed: false,
            fields: ["phoneNumber", "purpose"]
        },
        // ── Insights — ordered per spec ──────────────────────────────────────
        {
            key: "formatSection",
            label: "Format",
            defaultCollapsed: true,
            fields: ["formatEnable"]
        },
        {
            key: "originalCarrierSection",
            label: "Original Carrier",
            defaultCollapsed: true,
            fields: ["originalCarrierEnable"]
        },
        {
            key: "currentCarrierSection",
            label: "Current Carrier",
            defaultCollapsed: true,
            fields: ["currentCarrierEnable"]
        },
        {
            key: "simSwapSection",
            label: "SIM Swap",
            defaultCollapsed: true,
            fields: ["simSwapEnable", "simSwapPeriod"]
        },
        {
            key: "subscriberMatchSection",
            label: "Subscriber Match",
            defaultCollapsed: true,
            fields: [
                "subscriberMatchEnable",
                "smIdDocument", "smGivenName", "smFamilyName", "smBirthdate",
                "smStreetName", "smStreetNumber", "smPostalCode",
                "smLocality", "smRegion", "smCountry", "smHouseNumberExtension"
            ]
        },
        {
            key: "numberRecyclingSection",
            label: "Number Recycling",
            defaultCollapsed: true,
            fields: ["numberRecyclingEnable", "numberRecyclingDate"]
        },
        {
            key: "locationVerificationSection",
            label: "Location Verification",
            defaultCollapsed: true,
            fields: ["locationVerificationEnable", "locationRadius", "locationLatitude", "locationLongitude"]
        },
        {
            key: "roamingSection",
            label: "Roaming",
            defaultCollapsed: true,
            fields: ["roamingEnable"]
        },
        {
            key: "reachabilitySection",
            label: "Reachability",
            defaultCollapsed: true,
            fields: ["reachabilityEnable"]
        },
        {
            key: "deviceSwapSection",
            label: "Device Swap",
            defaultCollapsed: true,
            fields: ["deviceSwapEnable", "deviceSwapPeriod"]
        },
        {
            key: "ageVerificationSection",
            label: "Age Verification",
            defaultCollapsed: true,
            fields: [
                "ageVerificationEnable", "ageThreshold",
                "ageVerGivenName", "ageVerFamilyName",
                "ageVerIncludeContentLock", "ageVerIncludeParentalControl"
            ]
        },
        {
            key: "subscriberTenureSection",
            label: "Subscriber Tenure",
            defaultCollapsed: true,
            fields: ["subscriberTenureEnable", "subscriberTenureDate"]
        },
        {
            key: "scamSignalSection",
            label: "Scam Signal",
            defaultCollapsed: true,
            fields: ["scamSignalEnable"]
        },
        {
            key: "advisorSection",
            label: "Advisor",
            defaultCollapsed: true,
            fields: ["advisorEnable"]
        },
        // ── Advanced ─────────────────────────────────────────────────────────
        {
            key: "advancedSection",
            label: "Advanced",
            defaultCollapsed: true,
            fields: ["apiRegion"]
        },
        // ── Storage ──────────────────────────────────────────────────────────
        {
            key: "storageOption",
            label: "Storage",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "section", key: "requestSection" },
        { type: "section", key: "formatSection" },
        { type: "section", key: "originalCarrierSection" },
        { type: "section", key: "currentCarrierSection" },
        { type: "section", key: "simSwapSection" },
        { type: "section", key: "subscriberMatchSection" },
        { type: "section", key: "numberRecyclingSection" },
        { type: "section", key: "locationVerificationSection" },
        { type: "section", key: "roamingSection" },
        { type: "section", key: "reachabilitySection" },
        { type: "section", key: "deviceSwapSection" },
        { type: "section", key: "ageVerificationSection" },
        { type: "section", key: "subscriberTenureSection" },
        { type: "section", key: "scamSignalSection" },
        { type: "section", key: "advisorSection" },
        { type: "section", key: "advancedSection" },
        { type: "section", key: "storageOption" }
    ],
    function: async ({ cognigy, config, childConfigs }) => {
        var _a, _b, _c, _d;
        const { api } = cognigy;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const typedConfig = config;
        const { connection, phoneNumber, purpose, apiRegion, 
        // SIM swap
        simSwapEnable, simSwapPeriod, 
        // Subscriber Match
        subscriberMatchEnable, smIdDocument, smGivenName, smFamilyName, smBirthdate, smStreetName, smStreetNumber, smPostalCode, smLocality, smRegion, smCountry, smHouseNumberExtension, 
        // Number Recycling
        numberRecyclingEnable, numberRecyclingDate, 
        // Location Verification
        locationVerificationEnable, locationRadius, locationLatitude, locationLongitude, 
        // Device Swap
        deviceSwapEnable, deviceSwapPeriod, 
        // Age Verification
        ageVerificationEnable, ageThreshold, ageVerGivenName, ageVerFamilyName, ageVerIncludeContentLock, ageVerIncludeParentalControl, 
        // Subscriber Tenure
        subscriberTenureEnable, subscriberTenureDate, 
        // Storage
        storeLocation, inputKey, contextKey } = typedConfig;
        const { applicationId, privateKey } = connection;
        try {
            const token = (0, jwtHelper_1.generateVonageJWT)(applicationId, privateKey);
            const region = apiRegion || "eu";
            const endpoint = `https://api-${region}.vonage.com/identity-insights/v1/requests`;
            // ── Build insights object — only include enabled insights ──────────
            const insights = {};
            if (typedConfig.formatEnable)
                insights.format = {};
            if (typedConfig.originalCarrierEnable)
                insights.original_carrier = {};
            if (typedConfig.currentCarrierEnable)
                insights.current_carrier = {};
            if (simSwapEnable) {
                const o = {};
                if (simSwapPeriod != null)
                    o.period = Number(simSwapPeriod);
                insights.sim_swap = o;
            }
            if (subscriberMatchEnable) {
                const o = {};
                if (smIdDocument)
                    o.id_document = smIdDocument;
                if (smGivenName)
                    o.given_name = smGivenName;
                if (smFamilyName)
                    o.family_name = smFamilyName;
                if (smBirthdate)
                    o.birthdate = smBirthdate;
                if (smStreetName)
                    o.street_name = smStreetName;
                if (smStreetNumber)
                    o.street_number = smStreetNumber;
                if (smPostalCode)
                    o.postal_code = smPostalCode;
                if (smLocality)
                    o.locality = smLocality;
                if (smRegion)
                    o.region = smRegion;
                if (smCountry)
                    o.country = smCountry;
                if (smHouseNumberExtension)
                    o.house_number_extension = smHouseNumberExtension;
                insights.subscriber_match = o;
            }
            if (numberRecyclingEnable) {
                const o = {};
                if (numberRecyclingDate)
                    o.date = numberRecyclingDate;
                insights.number_recycling = o;
            }
            if (locationVerificationEnable) {
                insights.location_verification = {
                    location: {
                        type: "CIRCLE",
                        radius: Number(locationRadius) || 3000,
                        center: {
                            latitude: Number(locationLatitude) || 0,
                            longitude: Number(locationLongitude) || 0
                        }
                    }
                };
            }
            if (typedConfig.roamingEnable)
                insights.roaming = {};
            if (typedConfig.reachabilityEnable)
                insights.reachability = {};
            if (deviceSwapEnable) {
                const o = {};
                if (deviceSwapPeriod != null)
                    o.period = Number(deviceSwapPeriod);
                insights.device_swap = o;
            }
            if (ageVerificationEnable) {
                const o = {};
                if (ageThreshold != null)
                    o.age_threshold = Number(ageThreshold);
                if (ageVerGivenName)
                    o.given_name = ageVerGivenName;
                if (ageVerFamilyName)
                    o.family_name = ageVerFamilyName;
                if (ageVerIncludeContentLock)
                    o.include_content_lock = true;
                if (ageVerIncludeParentalControl)
                    o.include_parental_control = true;
                insights.age_verification = o;
            }
            if (subscriberTenureEnable) {
                const o = {};
                if (subscriberTenureDate)
                    o.date = subscriberTenureDate;
                insights.subscriber_tenure = o;
            }
            if (typedConfig.scamSignalEnable)
                insights.scam_signal = {};
            if (typedConfig.advisorEnable)
                insights.advisor = {};
            if (Object.keys(insights).length === 0) {
                throw new Error("Please enable at least one insight before running this node.");
            }
            // ── Build request body ─────────────────────────────────────────────
            const body = {
                phone_number: String(phoneNumber),
                insights
            };
            if (purpose)
                body.purpose = String(purpose);
            const response = await axios_1.default.post(endpoint, body, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Vonage-Product-Path": "extension-cognigy"
                }
            });
            const result = { success: true, requestId: (_a = response.data) === null || _a === void 0 ? void 0 : _a.request_id, data: response.data };
            if (storeLocation === "context") {
                api.addToContext(contextKey, result, "simple");
            }
            else {
                api.addToInput(inputKey, result);
            }
            const onSuccessChild = childConfigs.find((c) => c.type === "onIdentityInsightsSuccess");
            if (onSuccessChild)
                api.setNextNode(onSuccessChild.id);
        }
        catch (err) {
            const e = err;
            const result = {
                success: false,
                error: (_d = (_c = (_b = e === null || e === void 0 ? void 0 : e.response) === null || _b === void 0 ? void 0 : _b.data) !== null && _c !== void 0 ? _c : e === null || e === void 0 ? void 0 : e.message) !== null && _d !== void 0 ? _d : "Unknown error"
            };
            if (storeLocation === "context") {
                api.addToContext(contextKey, result, "simple");
            }
            else {
                api.addToInput(inputKey, result);
            }
            const onErrorChild = childConfigs.find((c) => c.type === "onIdentityInsightsError");
            if (onErrorChild)
                api.setNextNode(onErrorChild.id);
        }
    }
});
exports.onIdentityInsightsSuccess = (0, extension_tools_1.createNodeDescriptor)({
    type: "onIdentityInsightsSuccess",
    parentType: "identityInsights",
    defaultLabel: "On Success",
    appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});
exports.onIdentityInsightsError = (0, extension_tools_1.createNodeDescriptor)({
    type: "onIdentityInsightsError",
    parentType: "identityInsights",
    defaultLabel: "On Error",
    appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
//# sourceMappingURL=identityInsights.js.map