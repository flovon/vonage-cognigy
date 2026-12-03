"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onRcsCapabilityError = exports.onRcsCapabilitySuccess = exports.rcsCapabilityCheckNode = void 0;
const extension_tools_1 = require("@cognigy/extension-tools");
const axios_1 = require("axios");
const jwtHelper_1 = require("../helpers/jwtHelper");
exports.rcsCapabilityCheckNode = (0, extension_tools_1.createNodeDescriptor)({
    type: "rcsCapabilityCheck",
    defaultLabel: "RCS Capability Check",
    summary: "Checks RCS capabilities for a device. Country code is resolved automatically via Identity Insights.",
    appearance: { color: "#1f3c88" },
    tags: ["vonage", "rcs", "insights"],
    dependencies: { children: ["onRcsCapabilitySuccess", "onRcsCapabilityError"] },
    fields: [
        // ── Connection ──────────────────────────────────────────────────────────
        {
            key: "connection",
            label: "Vonage JWT Connection",
            type: "connection",
            params: { connectionType: "vonageJWT", required: true }
        },
        // ── Core ────────────────────────────────────────────────────────────────
        {
            key: "senderId",
            label: "RCS Agent Sender ID",
            description: "The Sender ID of your RCS Agent, e.g. VonageAgent.",
            type: "cognigyText",
            defaultValue: "",
            params: { required: true }
        },
        {
            key: "msisdn",
            label: "Phone Number (E.164)",
            description: "Device phone number without leading +, e.g. 447700900001. The country code is resolved automatically.",
            type: "cognigyText",
            defaultValue: "",
            params: { required: true }
        },
        // ── Advanced ────────────────────────────────────────────────────────────
        {
            key: "insightRegion",
            label: "Identity Insights Region",
            description: "Region used for the internal Identity Insights call that resolves the country code.",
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
        {
            key: "countryOverride",
            label: "Country Code Override (optional)",
            description: "ISO 3166-1 alpha-2 code, e.g. DE. If set, skips the automatic Identity Insights lookup.",
            type: "cognigyText",
            defaultValue: ""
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
            key: "mainSection",
            label: "RCS Agent & Device",
            defaultCollapsed: false,
            fields: ["senderId", "msisdn"]
        },
        {
            key: "advancedSection",
            label: "Advanced",
            defaultCollapsed: true,
            fields: ["insightRegion", "countryOverride"]
        },
        {
            key: "storageOption",
            label: "Storage",
            defaultCollapsed: true,
            fields: ["storeLocation", "inputKey", "contextKey"]
        }
    ],
    form: [
        { type: "field", key: "connection" },
        { type: "section", key: "mainSection" },
        { type: "section", key: "advancedSection" },
        { type: "section", key: "storageOption" }
    ],
    function: async ({ cognigy, config, childConfigs }) => {
        var _a, _b, _c, _d, _e, _f;
        const { api } = cognigy;
        const { connection, senderId, msisdn, insightRegion, countryOverride, storeLocation, inputKey, contextKey } = config;
        const { applicationId, privateKey } = connection;
        try {
            const token = (0, jwtHelper_1.generateVonageJWT)(applicationId, privateKey);
            // ── Step 1: Resolve country code ──────────────────────────────────
            let country;
            if (countryOverride && String(countryOverride).trim().length > 0) {
                // Manual override — skip Identity Insights call
                country = String(countryOverride).trim().toUpperCase();
            }
            else {
                // Automatic lookup via Identity Insights Format insight
                const iiRegion = insightRegion || "eu";
                const iiEndpoint = `https://api-${iiRegion}.vonage.com/identity-insights/v1/requests`;
                const iiResponse = await axios_1.default.post(iiEndpoint, {
                    phone_number: String(msisdn),
                    insights: { format: {} }
                }, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "Vonage-Product-Path": "extension-cognigy"
                    }
                });
                const countryCode = (_c = (_b = (_a = iiResponse.data) === null || _a === void 0 ? void 0 : _a.insights) === null || _b === void 0 ? void 0 : _b.format) === null || _c === void 0 ? void 0 : _c.country_code;
                if (!countryCode) {
                    throw new Error(`Identity Insights could not resolve a country code for ${msisdn}. ` +
                        "Check the number format or use the Country Code Override field.");
                }
                country = countryCode.toUpperCase();
            }
            // ── Step 2: RCS Capability Check ──────────────────────────────────
            const rcsEndpoint = `https://api.nexmo.com/v1/channel-manager/rcs/agents/${encodeURIComponent(String(senderId))}/devices/capabilities`;
            const rcsResponse = await axios_1.default.post(rcsEndpoint, { msisdn: String(msisdn), country }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "Vonage-Product-Path": "extension-cognigy"
                }
            });
            if (storeLocation === "context") {
                api.addToContext(contextKey, rcsResponse.data, "simple");
            }
            else {
                api.addToInput(inputKey, rcsResponse.data);
            }
            const onSuccess = childConfigs.find((c) => c.type === "onRcsCapabilitySuccess");
            if (onSuccess)
                api.setNextNode(onSuccess.id);
        }
        catch (err) {
            const e = err;
            const errData = (_e = (_d = e === null || e === void 0 ? void 0 : e.response) === null || _d === void 0 ? void 0 : _d.data) !== null && _e !== void 0 ? _e : { error: (_f = e === null || e === void 0 ? void 0 : e.message) !== null && _f !== void 0 ? _f : "Unknown error" };
            if (storeLocation === "context") {
                api.addToContext(contextKey, errData, "simple");
            }
            else {
                api.addToInput(inputKey, errData);
            }
            const onError = childConfigs.find((c) => c.type === "onRcsCapabilityError");
            if (onError)
                api.setNextNode(onError.id);
        }
    }
});
exports.onRcsCapabilitySuccess = (0, extension_tools_1.createNodeDescriptor)({
    type: "onRcsCapabilitySuccess",
    parentType: "rcsCapabilityCheck",
    defaultLabel: "On Success",
    appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});
exports.onRcsCapabilityError = (0, extension_tools_1.createNodeDescriptor)({
    type: "onRcsCapabilityError",
    parentType: "rcsCapabilityCheck",
    defaultLabel: "On Error",
    appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
//# sourceMappingURL=rcsCapabilityCheck.js.map