import { createNodeDescriptor, INodeFunctionBaseParams } from "@cognigy/extension-tools";
import axios from "axios";
import { generateVonageJWT } from "../helpers/jwtHelper";

export const rcsCapabilityCheckNode = createNodeDescriptor({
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
					{ label: "Input",   value: "input"   },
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
		{ type: "field",   key: "connection"     },
		{ type: "section", key: "mainSection"    },
		{ type: "section", key: "advancedSection"},
		{ type: "section", key: "storageOption"  }
	],

	function: async ({ cognigy, config, childConfigs }: INodeFunctionBaseParams) => {
		const { api } = cognigy;
		const {
			connection, senderId, msisdn,
			insightRegion, countryOverride,
			storeLocation, inputKey, contextKey
		} = config as Record<string, any>;
		const { applicationId, privateKey } = connection as { applicationId: string; privateKey: string };

		try {
			const token = generateVonageJWT(applicationId, privateKey);

			// ── Step 1: Resolve country code ──────────────────────────────────
			let country: string;

			if (countryOverride && String(countryOverride).trim().length > 0) {
				// Manual override — skip Identity Insights call
				country = String(countryOverride).trim().toUpperCase();
			} else {
				// Automatic lookup via Identity Insights Format insight
				const iiRegion   = (insightRegion as string) || "eu";
				const iiEndpoint = `https://api-${iiRegion}.vonage.com/identity-insights/v1/requests`;

				const iiResponse = await axios.post(
					iiEndpoint,
					{
						phone_number: String(msisdn),
						insights:     { format: {} }
					},
					{
						headers: {
							Authorization:         `Bearer ${token}`,
							"Content-Type":        "application/json",
							"Accept":              "application/json",
							"Vonage-Product-Path": "extension-cognigy"
						}
					}
				);

				const countryCode = iiResponse.data?.insights?.format?.country_code as string | undefined;
				if (!countryCode) {
					throw new Error(
						`Identity Insights could not resolve a country code for ${msisdn}. ` +
						"Check the number format or use the Country Code Override field."
					);
				}
				country = countryCode.toUpperCase();
			}

			// ── Step 2: RCS Capability Check ──────────────────────────────────
			const rcsEndpoint =
				`https://api.nexmo.com/v1/channel-manager/rcs/agents/${encodeURIComponent(String(senderId))}/devices/capabilities`;

			const rcsResponse = await axios.post(
				rcsEndpoint,
				{ msisdn: String(msisdn), country },
				{
					headers: {
						Authorization:         `Bearer ${token}`,
						"Content-Type":        "application/json",
						"Accept":              "application/json",
						"Vonage-Product-Path": "extension-cognigy"
					}
				}
			);

			if (storeLocation === "context") {
				api.addToContext(contextKey as string, rcsResponse.data, "simple");
			} else {
				(api as any).addToInput(inputKey as string, rcsResponse.data);
			}
			const onSuccess = childConfigs.find((c: { type: string }) => c.type === "onRcsCapabilitySuccess");
			if (onSuccess) api.setNextNode(onSuccess.id);

		} catch (err: unknown) {
			const e = err as { response?: { data?: unknown }; message?: string };
			const errData = e?.response?.data ?? { error: e?.message ?? "Unknown error" };
			if (storeLocation === "context") {
				api.addToContext(contextKey as string, errData, "simple");
			} else {
				(api as any).addToInput(inputKey as string, errData);
			}
			const onError = childConfigs.find((c: { type: string }) => c.type === "onRcsCapabilityError");
			if (onError) api.setNextNode(onError.id);
		}
	}
});

export const onRcsCapabilitySuccess = createNodeDescriptor({
	type: "onRcsCapabilitySuccess",
	parentType: "rcsCapabilityCheck",
	defaultLabel: "On Success",
	appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});

export const onRcsCapabilityError = createNodeDescriptor({
	type: "onRcsCapabilityError",
	parentType: "rcsCapabilityCheck",
	defaultLabel: "On Error",
	appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
