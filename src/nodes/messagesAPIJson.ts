import { createNodeDescriptor, INodeFunctionBaseParams } from "@cognigy/extension-tools";
import axios from "axios";
import { generateVonageJWT } from "../helpers/jwtHelper";

function parseJSON<T = unknown>(val: unknown): T | undefined {
	if (val == null) return undefined;
	if (typeof val === "object") return val as T;
	try { return JSON.parse(String(val)) as T; } catch { return undefined; }
}

export const messagesAPIJsonNode = createNodeDescriptor({
	type: "messagesAPIJson",
	defaultLabel: "Messages API (Raw JSON)",
	summary: "POST a raw JSON payload directly to the Vonage Messages API — full control over every field",
	appearance: { color: "#1f3c88" },
	tags: ["message", "vonage", "json"],
	dependencies: { children: ["onMessagesJsonSuccess", "onMessagesJsonError"] },

	fields: [
		{
			key: "connection",
			label: "Vonage JWT Connection",
			type: "connection",
			params: { connectionType: "vonageJWT", required: true }
		},
		{
			key: "rawJson",
			label: "Messages API Payload (JSON)",
			description: "Complete Vonage Messages API request body. Must include at minimum: channel, message_type, from, to. Optionally add failover, client_ref, ttl, etc.",
			type: "json",
			defaultValue: {
				"channel": "mms",
				"message_type": "image",
				"from": "15551234567",
				"to": "14155550100",
				"image": {
					"url": "https://example.com/image.jpg",
					"caption": "Check out this image!"
				},
				"failover": [
					{
						"channel": "sms",
						"message_type": "text",
						"from": "15551234567",
						"to": "14155550100",
						"text": "Fallback: Check out https://example.com/image.jpg"
					}
				]
			},
			params: { required: true }
		},
		{
			key: "apiRegion",
			label: "API Region",
			type: "select",
			defaultValue: "api",
			params: {
				required: false,
				options: [
					{ label: "Global  (api.nexmo.com)",       value: "api"    },
					{ label: "EU      (api-eu.vonage.com)",   value: "api-eu" },
					{ label: "AP      (api-ap.vonage.com)",   value: "api-ap" },
					{ label: "CA      (api-ca.vonage.com)",   value: "api-ca" }
				]
			}
		},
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
			key: "payloadSection",
			label: "Payload",
			defaultCollapsed: false,
			fields: ["rawJson"]
		},
		{
			key: "advancedSection",
			label: "Advanced",
			defaultCollapsed: true,
			fields: ["apiRegion"]
		},
		{
			key: "storageOption",
			label: "Storage",
			defaultCollapsed: true,
			fields: ["storeLocation", "inputKey", "contextKey"]
		}
	],

	form: [
		{ type: "field",   key: "connection"      },
		{ type: "section", key: "payloadSection"  },
		{ type: "section", key: "advancedSection" },
		{ type: "section", key: "storageOption"   }
	],

	function: async ({ cognigy, config, childConfigs }: INodeFunctionBaseParams) => {
		const { api } = cognigy;
		const { connection, rawJson, apiRegion, storeLocation, inputKey, contextKey } = config as Record<string, any>;
		const { applicationId, privateKey } = connection as { applicationId: string; privateKey: string };

		try {
			const token    = generateVonageJWT(applicationId, privateKey);
			const REGION_HOST: Record<string, string> = {
				"api":    "api.nexmo.com",
				"api-eu": "api-eu.vonage.com",
				"api-ap": "api-ap.vonage.com",
				"api-ca": "api-ca.vonage.com",
			};
			const host     = REGION_HOST[(apiRegion as string) || "api"] ?? "api.nexmo.com";
			const endpoint = `https://${host}/v1/messages`;

			const body = parseJSON<Record<string, unknown>>(rawJson);
			if (!body || typeof body !== "object" || Array.isArray(body)) {
				throw new Error("Invalid JSON payload — must be a JSON object.");
			}

			const response = await axios.post(endpoint, body, {
				headers: {
					Authorization:          `Bearer ${token}`,
					"Content-Type":         "application/json",
					"Accept":               "application/json",
					"Vonage-Product-Path":  "extension-cognigy"
				}
			});

			const result = {
				success:     true,
				messageUuid: response.data?.message_uuid,
				data:        response.data
			};

			if (storeLocation === "context") {
				api.addToContext(contextKey as string, result, "simple");
			} else {
				(api as any).addToInput(inputKey as string, result);
			}
			const onSuccessChild = (childConfigs as any[]).find((c: any) => c.type === "onMessagesJsonSuccess");
			if (onSuccessChild) api.setNextNode(onSuccessChild.id);

		} catch (err: unknown) {
			const e = err as { response?: { data?: unknown }; message?: string };
			const result = {
				success: false,
				error:   e?.response?.data ?? e?.message ?? "Unknown error"
			};
			if (storeLocation === "context") {
				api.addToContext(contextKey as string, result, "simple");
			} else {
				(api as any).addToInput(inputKey as string, result);
			}
			const onErrorChild = (childConfigs as any[]).find((c: any) => c.type === "onMessagesJsonError");
			if (onErrorChild) api.setNextNode(onErrorChild.id);
		}
	}
});

export const onMessagesJsonSuccess = createNodeDescriptor({
	type: "onMessagesJsonSuccess",
	parentType: "messagesAPIJson",
	defaultLabel: "On Success",
	appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});

export const onMessagesJsonError = createNodeDescriptor({
	type: "onMessagesJsonError",
	parentType: "messagesAPIJson",
	defaultLabel: "On Error",
	appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
