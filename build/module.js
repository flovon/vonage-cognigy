"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const extension_tools_1 = require("@cognigy/extension-tools");
// ── Connections ───────────────────────────────────────────────────────────────
const vonageConnection_1 = require("./connections/vonageConnection");
const vonageLegacyConnection_1 = require("./connections/vonageLegacyConnection");
// ── v5.0 Nodes ────────────────────────────────────────────────────────────────
const sendMessagesAPI_1 = require("./nodes/sendMessagesAPI");
const messagesAPIJson_1 = require("./nodes/messagesAPIJson");
const identityInsights_1 = require("./nodes/identityInsights");
const rcsCapabilityCheck_1 = require("./nodes/rcsCapabilityCheck");
const sendVerifyV2_1 = require("./nodes/sendVerifyV2");
const checkVerifyV2_1 = require("./nodes/checkVerifyV2");
// ── Legacy Nodes (v4.0 backward compatibility) ────────────────────────────────
const sendSMSLegacy_1 = require("./nodes/sendSMSLegacy");
const sendVerifyPinLegacy_1 = require("./nodes/sendVerifyPinLegacy");
const checkVerifyPinLegacy_1 = require("./nodes/checkVerifyPinLegacy");
exports.default = (0, extension_tools_1.createExtension)({
    nodes: [
        // v5.0 — Messages API (JWT) — guided
        sendMessagesAPI_1.sendMessagesAPINode,
        sendMessagesAPI_1.onMessagesSuccess,
        sendMessagesAPI_1.onMessagesError,
        // v5.0 — Messages API (JWT) — raw JSON
        messagesAPIJson_1.messagesAPIJsonNode,
        messagesAPIJson_1.onMessagesJsonSuccess,
        messagesAPIJson_1.onMessagesJsonError,
        // v5.0 — Identity Insights
        identityInsights_1.identityInsightsNode,
        identityInsights_1.onIdentityInsightsSuccess,
        identityInsights_1.onIdentityInsightsError,
        // v5.0 — RCS Capability Check
        rcsCapabilityCheck_1.rcsCapabilityCheckNode,
        rcsCapabilityCheck_1.onRcsCapabilitySuccess,
        rcsCapabilityCheck_1.onRcsCapabilityError,
        // v5.0 — Verify V2 (JWT)
        sendVerifyV2_1.sendVerifyV2Node,
        checkVerifyV2_1.checkVerifyV2Node,
        checkVerifyV2_1.onVerifyValid,
        checkVerifyV2_1.onVerifyInvalid,
        // Legacy — Nexmo REST API (API Key & Secret)
        sendSMSLegacy_1.sendSMSLegacyNode,
        sendSMSLegacy_1.onSuccess,
        sendSMSLegacy_1.onError,
        sendVerifyPinLegacy_1.sendVerifyPinLegacyNode,
        checkVerifyPinLegacy_1.checkVerifyPinLegacyNode,
        checkVerifyPinLegacy_1.onValid,
        checkVerifyPinLegacy_1.onInvalid
    ],
    connections: [
        vonageConnection_1.vonageJWTConnection,
        vonageLegacyConnection_1.vonageLegacyConnection
    ],
    options: {
        label: "Vonage"
    }
});
//# sourceMappingURL=module.js.map