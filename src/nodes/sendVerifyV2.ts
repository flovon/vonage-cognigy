import { createNodeDescriptor, INodeFunctionBaseParams } from "@cognigy/extension-tools";
import axios from "axios";
import { generateVonageJWT } from "../helpers/jwtHelper";

export interface ISendVerifyV2Params extends INodeFunctionBaseParams {
	config: {
		connection: { applicationId: string; privateKey: string };
		brand: string;
		primaryChannel: "sms" | "rcs" | "email" | "voice";
		to: string;
		// Email-specific
		fromEmail?: string;
		fromEmailName?: string;
		// RCS-specific
		rcsAgentId?: string;
		// Secondary fallback
		secondaryChannel: "none" | "sms" | "voice";
		secondaryTo?: string;
		// Code config
		codeLength: "4" | "6";
		pinExpiry: number;
		locale: string;
		storeLocation: "input" | "context";
		inputKey: string;
		contextKey: string;
	};
	childConfigs: { id: string; type: string; config: Record<string, unknown> }[];
}

export const sendVerifyV2Node = createNodeDescriptor({
	type: "sendVerifyV2",
	defaultLabel: "Send Verify V2",
	summary: "Starts a Vonage Verify V2 request (SMS, RCS, Email, Voice) with optional fallback channel",
	fields: [
		{
			key: "connection",
			label: "Vonage Connection",
			type: "connection",
			params: { connectionType: "vonage", required: true }
		},
		{
			key: "brand",
			label: "Brand Name",
			description: "The brand shown in the verification message, e.g. 'Acme Corp'",
			type: "cognigyText",
			defaultValue: "Vonage",
			params: { required: true }
		},
		{
			key: "primaryChannel",
			label: "Primary Channel",
			description: "Channel used for the first verification attempt",
			type: "select",
			defaultValue: "sms",
			params: {
				required: true,
				options: [
					{ label: "SMS", value: "sms" },
					{ label: "RCS", value: "rcs" },
					{ label: "Email", value: "email" },
					{ label: "Voice (TTS)", value: "voice" }
				]
			}
		},
		{
			key: "to",
			label: "To (Phone or Email)",
			description: "E.164 phone number for SMS/RCS/Voice (e.g. 49151234567) or email address for Email channel",
			type: "cognigyText",
			defaultValue: "49151234567",
			params: { required: true }
		},
		// ── Email-specific fields ───────────────────────────────────────────
		{
			key: "fromEmail",
			label: "From Email Address",
			description: "Sender email address for the verification email",
			type: "cognigyText",
			defaultValue: "verify@example.com",
			condition: { key: "primaryChannel", value: "email" }
		},
		{
			key: "fromEmailName",
			label: "From Email Name",
			description: "Display name for the sender email",
			type: "cognigyText",
			defaultValue: "Verification",
			condition: { key: "primaryChannel", value: "email" }
		},
		// ── RCS-specific fields ─────────────────────────────────────────────
		{
			key: "rcsAgentId",
			label: "RCS Agent ID",
			description: "Your Vonage RCS Sender ID (required when primary channel is RCS)",
			type: "cognigyText",
			condition: { key: "primaryChannel", value: "rcs" }
		},
		// ── Fallback channel ────────────────────────────────────────────────
		{
			key: "secondaryChannel",
			label: "Fallback Channel",
			description: "Automatically retried if the primary channel fails",
			type: "select",
			defaultValue: "none",
			params: {
				options: [
					{ label: "None", value: "none" },
					{ label: "SMS", value: "sms" },
					{ label: "Voice (TTS)", value: "voice" }
				]
			}
		},
		{
			key: "secondaryTo",
			label: "Fallback Recipient",
			description: "Phone number for the fallback channel (leave empty to reuse primary 'To')",
			type: "cognigyText",
			defaultValue: "",
			condition: { key: "secondaryChannel", value: "sms" }
		},
		// ── Code config ─────────────────────────────────────────────────────
		{
			key: "codeLength",
			label: "Code Length",
			type: "select",
			defaultValue: "6",
			params: {
				options: [
					{ label: "4 digits", value: "4" },
					{ label: "6 digits", value: "6" }
				]
			}
		},
		{
			key: "pinExpiry",
			label: "Code Expiry (seconds)",
			description: "How long the code is valid (60–900 seconds)",
			type: "number",
			defaultValue: 300
		},
		{
			key: "locale",
			label: "Locale",
			description: "BCP-47 locale for voice/email language, e.g. en-us, de-de, fr-fr",
			type: "cognigyText",
			defaultValue: "en-us"
		},
		// ── Storage ─────────────────────────────────────────────────────────
		{
			key: "storeLocation",
			type: "select",
			label: "Store Result In",
			params: {
				options: [
					{ label: "Input", value: "input" },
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
			key: "channelSection",
			label: "Channel Configuration",
			defaultCollapsed: false,
			fields: ["primaryChannel", "to", "fromEmail", "fromEmailName", "rcsAgentId", "secondaryChannel", "secondaryTo"]
		},
		{
			key: "codeSection",
			label: "Code Settings",
			defaultCollapsed: true,
			fields: ["codeLength", "pinExpiry", "locale"]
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
		{ type: "field", key: "connection" },
		{ type: "field", key: "brand" },
		{ type: "section", key: "channelSection" },
		{ type: "section", key: "codeSection" },
		{ type: "section", key: "storageOption" }
	],
	appearance: { color: "#fff" },

	// @ts-ignore
	function: async ({ cognigy, config }: ISendVerifyV2Params) => {
		const { api } = cognigy;
		const {
			connection, brand,
			primaryChannel, to,
			fromEmail, fromEmailName, rcsAgentId,
			secondaryChannel, secondaryTo,
			codeLength, pinExpiry, locale,
			storeLocation, inputKey, contextKey
		} = config;
		const { applicationId, privateKey } = connection;

		try {
			const token = generateVonageJWT(applicationId, privateKey);

			// Build primary workflow step
			const primaryStep = buildWorkflowStep(primaryChannel, to, { fromEmail, fromEmailName, rcsAgentId });
			const workflow: unknown[] = [primaryStep];

			// Build secondary/fallback step
			if (secondaryChannel && secondaryChannel !== "none") {
				const fallbackTo = secondaryTo?.trim() || to;
				workflow.push(buildWorkflowStep(secondaryChannel, fallbackTo, {}));
			}

			const body: Record<string, unknown> = {
				brand,
				workflow,
				code_length: parseInt(codeLength, 10),
				channel_timeout: Math.max(60, Math.min(900, pinExpiry ?? 300)),
				locale: locale || "en-us"
			};

			const response = await axios.post(
				"https://api.nexmo.com/v2/verify",
				body,
				{
					headers: {
						Authorization: `Bearer ${token}`,
				"Vonage-Product-Path": "extension-cognigy",
						"Content-Type": "application/json",
						Accept: "application/json"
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

/** Builds a single Verify V2 workflow step based on channel type */
function buildWorkflowStep(
	channel: string,
	to: string,
	opts: { fromEmail?: string; fromEmailName?: string; rcsAgentId?: string }
): Record<string, unknown> {
	switch (channel) {
		case "email":
			return {
				channel: "email",
				to,
				from: opts.fromEmail ?? "verify@vonage.com",
				from_name: opts.fromEmailName ?? "Verification"
			};
		case "rcs":
			return {
				channel: "rcs",
				to,
				...(opts.rcsAgentId ? { from: opts.rcsAgentId } : {})
			};
		case "voice":
			return { channel: "voice", to };
		case "sms":
		default:
			return { channel: "sms", to };
	}
}
