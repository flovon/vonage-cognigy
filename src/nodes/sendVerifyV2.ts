import { createNodeDescriptor, INodeFunctionBaseParams } from "@cognigy/extension-tools";
import axios from "axios";
import { generateVonageJWT } from "../helpers/jwtHelper";

export interface ISendVerifyV2Params extends INodeFunctionBaseParams {
	config: {
		connection: { applicationId: string; privateKey: string };
		brand: string;
		// Primary channel
		primaryChannel: "sms" | "rcs" | "email" | "voice" | "whatsapp";
		to: string;
		// SMS-specific
		smsFrom?: string;
		appHash?: string;
		// RCS-specific (REQUIRED by spec when channel=rcs)
		rcsAgentId?: string;
		// Email-specific
		fromEmail?: string;
		// WhatsApp-specific (REQUIRED by spec when channel=whatsapp)
		whatsappFrom?: string;
		whatsappMode?: "otp_code" | "zero_tap";
		// Secondary fallback
		secondaryChannel: "none" | "sms" | "rcs" | "email" | "voice" | "whatsapp";
		secondaryTo?: string;
		// Tertiary fallback
		tertiaryChannel: "none" | "sms" | "rcs" | "email" | "voice" | "whatsapp";
		tertiaryTo?: string;
		// Code config
		codeLength: "4" | "5" | "6" | "7" | "8" | "9" | "10";
		customCode?: string;
		pinExpiry: number;
		locale: string;
		reuseCode?: boolean;
		clientRef?: string;
		storeLocation: "input" | "context";
		inputKey: string;
		contextKey: string;
	};
	childConfigs: { id: string; type: string; config: Record<string, unknown> }[];
}

const CHANNEL_OPTIONS = [
	{ label: "None",        value: "none"     },
	{ label: "SMS",         value: "sms"      },
	{ label: "RCS",         value: "rcs"      },
	{ label: "Email",       value: "email"    },
	{ label: "Voice (TTS)", value: "voice"    },
	{ label: "WhatsApp",    value: "whatsapp" }
];

export const sendVerifyV2Node = createNodeDescriptor({
	type: "sendVerifyV2",
	defaultLabel: "Send Verify V2",
	summary: "Starts a Vonage Verify V2 request with up to 3 workflow channels (SMS, RCS, Email, Voice, WhatsApp)",
	fields: [
		{
			key: "connection",
			label: "Vonage Connection",
			type: "connection",
			params: { connectionType: "vonageJWT", required: true }
		},
		{
			key: "brand",
			label: "Brand Name",
			description: "The brand shown in the verification message, max 18 characters (e.g. 'Acme Corp')",
			type: "cognigyText",
			defaultValue: "Vonage",
			params: { required: true }
		},
		// ── Primary channel ─────────────────────────────────────────────────
		{
			key: "primaryChannel",
			label: "Primary Channel",
			description: "Channel used for the first verification attempt",
			type: "select",
			defaultValue: "sms",
			params: {
				required: true,
				options: CHANNEL_OPTIONS.filter(o => o.value !== "none")
			}
		},
		{
			key: "to",
			label: "To (Phone or Email)",
			description: "E.164 phone number for SMS/RCS/Voice/WhatsApp (e.g. 447700900000) or email address for Email channel",
			type: "cognigyText",
			defaultValue: "",
			params: { required: true }
		},
		// SMS
		{
			key: "smsFrom",
			label: "SMS From (Sender ID)",
			description: "Optional alphanumeric (max 11 chars) or numeric (max 15 chars, E.164) sender ID. Defaults to Brand if omitted.",
			type: "cognigyText",
			defaultValue: "",
			condition: { key: "primaryChannel", value: "sms" }
		},
		{
			key: "appHash",
			label: "Android App Hash",
			description: "Optional 11-character Android application hash for automatic code detection on the user's device.",
			type: "cognigyText",
			defaultValue: "",
			condition: { key: "primaryChannel", value: "sms" }
		},
		// RCS
		{
			key: "rcsAgentId",
			label: "RCS Agent ID",
			description: "Your Vonage RCS Sender ID — REQUIRED when using RCS channel.",
			type: "cognigyText",
			defaultValue: "",
			condition: { key: "primaryChannel", value: "rcs" }
		},
		// Email
		{
			key: "fromEmail",
			label: "From Email Address",
			description: "The email address the verification is sent from.",
			type: "cognigyText",
			defaultValue: "verify@example.com",
			condition: { key: "primaryChannel", value: "email" }
		},
		// WhatsApp
		{
			key: "whatsappFrom",
			label: "WhatsApp Sender Number",
			description: "Your WABA-connected number in E.164 format — REQUIRED when using WhatsApp channel.",
			type: "cognigyText",
			defaultValue: "",
			condition: { key: "primaryChannel", value: "whatsapp" }
		},
		{
			key: "whatsappMode",
			label: "WhatsApp Mode",
			description: "'otp_code' shows a code the user types in. 'zero_tap' enables automatic one-tap verification on Android.",
			type: "select",
			defaultValue: "otp_code",
			params: {
				options: [
					{ label: "OTP Code (default)", value: "otp_code" },
					{ label: "Zero Tap (Android auto-verify)", value: "zero_tap" }
				]
			},
			condition: { key: "primaryChannel", value: "whatsapp" }
		},
		// ── Secondary (fallback 1) ───────────────────────────────────────────
		{
			key: "secondaryChannel",
			label: "Fallback Channel 1",
			description: "Retried if the primary channel fails or times out",
			type: "select",
			defaultValue: "none",
			params: { options: CHANNEL_OPTIONS }
		},
		{
			key: "secondaryTo",
			label: "Fallback 1 Recipient",
			description: "Phone or email for fallback 1 (leave empty to reuse primary 'To')",
			type: "cognigyText",
			defaultValue: ""
		},
		// ── Tertiary (fallback 2) ────────────────────────────────────────────
		{
			key: "tertiaryChannel",
			label: "Fallback Channel 2",
			description: "Retried if fallback 1 also fails (requires Fallback Channel 1 to be set)",
			type: "select",
			defaultValue: "none",
			params: { options: CHANNEL_OPTIONS }
		},
		{
			key: "tertiaryTo",
			label: "Fallback 2 Recipient",
			description: "Phone or email for fallback 2 (leave empty to reuse primary 'To')",
			type: "cognigyText",
			defaultValue: ""
		},
		// ── Code config ─────────────────────────────────────────────────────
		{
			key: "codeLength",
			label: "Code Length",
			description: "Number of digits in the OTP code (applies to all channels in the workflow)",
			type: "select",
			defaultValue: "6",
			params: {
				options: [
					{ label: "4 digits",  value: "4"  },
					{ label: "5 digits",  value: "5"  },
					{ label: "6 digits",  value: "6"  },
					{ label: "7 digits",  value: "7"  },
					{ label: "8 digits",  value: "8"  },
					{ label: "9 digits",  value: "9"  },
					{ label: "10 digits", value: "10" }
				]
			}
		},
		{
			key: "customCode",
			label: "Custom Code",
			description: "Optional: provide your own 4–10 character alphanumeric code instead of a Vonage-generated one. Only supported on the Verify Conversion pricing model.",
			type: "cognigyText",
			defaultValue: ""
		},
		{
			key: "pinExpiry",
			label: "Channel Timeout (seconds)",
			description: "Seconds to wait before moving to the next channel in the workflow (15–900, default 300)",
			type: "number",
			defaultValue: 300
		},
		{
			key: "locale",
			label: "Locale",
			description: "BCP-47 locale for voice/email language (e.g. en-us, de-de, fr-fr)",
			type: "cognigyText",
			defaultValue: "en-us"
		},
		{
			key: "reuseCode",
			label: "Reuse Code Across Channels",
			description: "When enabled, fallback channels reuse the same PIN code as the primary channel instead of generating a new one.",
			type: "toggle",
			defaultValue: false
		},
		{
			key: "clientRef",
			label: "Client Reference",
			description: "Optional alphanumeric reference (max 40 chars) included in all callbacks for this request. Useful for correlating events.",
			type: "cognigyText",
			defaultValue: ""
		},
		// ── Storage ─────────────────────────────────────────────────────────
		{
			key: "storeLocation",
			type: "select",
			label: "Store Result In",
			params: {
				options: [
					{ label: "Input",   value: "input"   },
					{ label: "Context", value: "context" }
				],
				required: true
			},
			defaultValue: "input"
		},
		{
			key: "inputKey",
			type: "cognigyText",
			label: "Input Key",
			defaultValue: "vonage.verify",
			condition: { key: "storeLocation", value: "input" }
		},
		{
			key: "contextKey",
			type: "cognigyText",
			label: "Context Key",
			defaultValue: "vonage.verify",
			condition: { key: "storeLocation", value: "context" }
		}
	],
	sections: [
		{
			key: "primarySection",
			label: "Primary Channel",
			defaultCollapsed: false,
			fields: ["primaryChannel", "to", "smsFrom", "appHash", "rcsAgentId", "fromEmail", "whatsappFrom", "whatsappMode"]
		},
		{
			key: "fallback1Section",
			label: "Fallback Channel 1",
			defaultCollapsed: true,
			fields: ["secondaryChannel", "secondaryTo"]
		},
		{
			key: "fallback2Section",
			label: "Fallback Channel 2",
			defaultCollapsed: true,
			fields: ["tertiaryChannel", "tertiaryTo"]
		},
		{
			key: "codeSection",
			label: "Code Settings",
			defaultCollapsed: true,
			fields: ["codeLength", "customCode", "pinExpiry", "locale", "reuseCode"]
		},
		{
			key: "advancedSection",
			label: "Advanced",
			defaultCollapsed: true,
			fields: ["clientRef"]
		},
		{
			key: "storageOption",
			label: "Storage Option",
			defaultCollapsed: true,
			fields: ["storeLocation", "inputKey", "contextKey"]
		}
	],
	tokens: [
		{
			label: "Verify V2 Request ID",
			type: "input",
			script: "input.vonage.verify.request_id"
		}
	],
	form: [
		{ type: "field",   key: "connection"       },
		{ type: "field",   key: "brand"            },
		{ type: "section", key: "primarySection"   },
		{ type: "section", key: "fallback1Section" },
		{ type: "section", key: "fallback2Section" },
		{ type: "section", key: "codeSection"      },
		{ type: "section", key: "advancedSection"  },
		{ type: "section", key: "storageOption"    }
	],
	appearance: { color: "#fff" },

	// @ts-ignore
	function: async ({ cognigy, config }: ISendVerifyV2Params) => {
		const { api } = cognigy;
		const {
			connection, brand,
			primaryChannel, to,
			smsFrom, appHash, rcsAgentId, fromEmail, whatsappFrom, whatsappMode,
			secondaryChannel, secondaryTo,
			tertiaryChannel, tertiaryTo,
			codeLength, customCode, pinExpiry, locale,
			reuseCode, clientRef,
			storeLocation, inputKey, contextKey
		} = config;
		const { applicationId, privateKey } = connection;

		try {
			const token = generateVonageJWT(applicationId, privateKey);

			const channelOpts = {
				smsFrom:       smsFrom?.trim()       || undefined,
				appHash:       appHash?.trim()        || undefined,
				rcsAgentId:    rcsAgentId?.trim()     || "",
				fromEmail:     fromEmail?.trim()      || "verify@vonage.com",
				whatsappFrom:  whatsappFrom?.trim()   || "",
				whatsappMode:  whatsappMode           || "otp_code"
			};

			// Build workflow — primary + up to 2 fallbacks (max 3 total per spec)
			const workflow: unknown[] = [
				buildWorkflowStep(primaryChannel, to, channelOpts, false)
			];

			if (secondaryChannel && secondaryChannel !== "none") {
				workflow.push(buildWorkflowStep(
					secondaryChannel,
					secondaryTo?.trim() || to,
					channelOpts,
					reuseCode ?? false
				));
			}

			if (tertiaryChannel && tertiaryChannel !== "none") {
				workflow.push(buildWorkflowStep(
					tertiaryChannel,
					tertiaryTo?.trim() || to,
					channelOpts,
					reuseCode ?? false
				));
			}

			const body: Record<string, unknown> = {
				brand,
				workflow,
				code_length:     parseInt(codeLength, 10),
				// spec minimum is 15, maximum is 900
				channel_timeout: Math.max(15, Math.min(900, pinExpiry ?? 300)),
				locale:          locale || "en-us"
			};

			// Optional global fields
			if (customCode?.trim()) {
				body.code = customCode.trim();
			}
			if (clientRef?.trim()) {
				body.client_ref = clientRef.trim();
			}

			const response = await axios.post(
				"https://api.nexmo.com/v2/verify",
				body,
				{
					headers: {
						Authorization:         `Bearer ${token}`,
						"Vonage-Product-Path": "extension-cognigy",
						"Content-Type":        "application/json",
						Accept:                "application/json"
					}
				}
			);

			const result = response.data;
			if (storeLocation === "context") {
				api.addToContext(contextKey, result, "simple");
			} else {
				(api as any).addToInput(inputKey, result);
			}
		} catch (error: any) {
			const errData = error.response?.data ?? error.message;
			if (storeLocation === "context") {
				api.addToContext(contextKey, errData, "simple");
			} else {
				(api as any).addToInput(inputKey, errData);
			}
		}
	}
});

/** Builds a single Verify V2 workflow step */
function buildWorkflowStep(
	channel: string,
	to: string,
	opts: {
		smsFrom?:     string;
		appHash?:     string;
		rcsAgentId:   string;
		fromEmail:    string;
		whatsappFrom: string;
		whatsappMode: string;
	},
	reuseCode: boolean
): Record<string, unknown> {
	switch (channel) {

		case "sms": {
			const step: Record<string, unknown> = { channel: "sms", to };
			if (opts.smsFrom)  step.from     = opts.smsFrom;
			if (opts.appHash)  step.app_hash = opts.appHash;
			if (reuseCode)     step.reuse_code = true;
			return step;
		}

		case "rcs": {
			// 'from' is REQUIRED by spec for RCS
			const step: Record<string, unknown> = { channel: "rcs", to, from: opts.rcsAgentId };
			if (reuseCode) step.reuse_code = true;
			return step;
		}

		case "email": {
			// Note: 'from_name' is NOT part of the MailChannel spec — only 'from' (email address)
			const step: Record<string, unknown> = { channel: "email", to, from: opts.fromEmail };
			if (reuseCode) step.reuse_code = true;
			return step;
		}

		case "voice": {
			const step: Record<string, unknown> = { channel: "voice", to };
			if (reuseCode) step.reuse_code = true;
			return step;
		}

		case "whatsapp": {
			// 'from' is REQUIRED by spec for WhatsApp
			const step: Record<string, unknown> = {
				channel: "whatsapp",
				to,
				from: opts.whatsappFrom,
				mode: opts.whatsappMode  // "otp_code" (default) | "zero_tap"
			};
			if (reuseCode) step.reuse_code = true;
			return step;
		}

		default:
			return { channel, to };
	}
}
