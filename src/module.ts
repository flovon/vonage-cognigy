import { createExtension } from "@cognigy/extension-tools";

// ── Connections ───────────────────────────────────────────────────────────────
import { vonageJWTConnection }    from "./connections/vonageConnection";
import { vonageLegacyConnection } from "./connections/vonageLegacyConnection";

// ── v5.0 Nodes ────────────────────────────────────────────────────────────────
import { sendMessagesAPINode, onMessagesSuccess, onMessagesError }                     from "./nodes/sendMessagesAPI";
import { messagesAPIJsonNode, onMessagesJsonSuccess, onMessagesJsonError }             from "./nodes/messagesAPIJson";
import { identityInsightsNode, onIdentityInsightsSuccess, onIdentityInsightsError }   from "./nodes/identityInsights";
import { rcsCapabilityCheckNode, onRcsCapabilitySuccess, onRcsCapabilityError }       from "./nodes/rcsCapabilityCheck";
import { sendVerifyV2Node }                                                            from "./nodes/sendVerifyV2";
import { checkVerifyV2Node, onVerifyValid, onVerifyInvalid }                           from "./nodes/checkVerifyV2";

// ── Legacy Nodes (v4.0 backward compatibility) ────────────────────────────────
import { sendSMSLegacyNode, onSuccess, onError }              from "./nodes/sendSMSLegacy";
import { sendVerifyPinLegacyNode }                            from "./nodes/sendVerifyPinLegacy";
import { checkVerifyPinLegacyNode, onValid, onInvalid }       from "./nodes/checkVerifyPinLegacy";

export default createExtension({
	nodes: [
		// v5.0 — Messages API (JWT) — guided
		sendMessagesAPINode,
		onMessagesSuccess,
		onMessagesError,

		// v5.0 — Messages API (JWT) — raw JSON
		messagesAPIJsonNode,
		onMessagesJsonSuccess,
		onMessagesJsonError,

		// v5.0 — Identity Insights
		identityInsightsNode,
		onIdentityInsightsSuccess,
		onIdentityInsightsError,

		// v5.0 — RCS Capability Check
		rcsCapabilityCheckNode,
		onRcsCapabilitySuccess,
		onRcsCapabilityError,

		// v5.0 — Verify V2 (JWT)
		sendVerifyV2Node,
		checkVerifyV2Node,
		onVerifyValid,
		onVerifyInvalid,

		// Legacy — Nexmo REST API (API Key & Secret)
		sendSMSLegacyNode,
		onSuccess,
		onError,
		sendVerifyPinLegacyNode,
		checkVerifyPinLegacyNode,
		onValid,
		onInvalid
	],
	connections: [
		vonageJWTConnection,
		vonageLegacyConnection
	],
	options: {
		label: "Vonage"
	}
});
