import { createNodeDescriptor, INodeFunctionBaseParams } from "@cognigy/extension-tools";
import axios from "axios";
import { generateVonageJWT } from "../helpers/jwtHelper";

export interface ICheckVerifyV2Params extends INodeFunctionBaseParams {
	config: {
		connection: { applicationId: string; privateKey: string };
		requestId: string;
		code: string;
		storeLocation: "input" | "context";
		inputKey: string;
		contextKey: string;
	};
	childConfigs: { id: string; type: string; config: Record<string, unknown> }[];
}

export const checkVerifyV2Node = createNodeDescriptor({
	type: "checkVerifyV2",
	defaultLabel: "Check Verify V2",
	summary: "Submits the user-provided code to Vonage Verify V2 and routes On Valid / On Invalid",
	fields: [
		{
			key: "connection",
			label: "Vonage Connection",
			type: "connection",
			params: { connectionType: "vonage", required: true }
		},
		{
			key: "requestId",
			label: "Request ID",
			description: "The request_id returned by the Send Verify V2 node",
			type: "cognigyText",
			defaultValue: "{{input.vonage.verify.request_id}}",
			params: { required: true }
		},
		{
			key: "code",
			label: "Verification Code",
			description: "The code entered by the user",
			type: "cognigyText",
			defaultValue: "{{input.text}}",
			params: { required: true }
		},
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
			defaultValue: "vonage.check",
			condition: { key: "storeLocation", value: "input" }
		},
		{
			key: "contextKey",
			type: "cognigyText",
			label: "Context Key",
			defaultValue: "vonage.check",
			condition: { key: "storeLocation", value: "context" }
		}
	],
	sections: [
		{
			key: "storageOption",
			label: "Storage Option",
			defaultCollapsed: true,
			fields: ["storeLocation", "inputKey", "contextKey"]
		}
	],
	form: [
		{ type: "field", key: "connection" },
		{ type: "field", key: "requestId" },
		{ type: "field", key: "code" },
		{ type: "section", key: "storageOption" }
	],
	appearance: { color: "#fff" },
	dependencies: { children: ["onVerifyValid", "onVerifyInvalid"] },

	// @ts-ignore
	function: async ({ cognigy, config, childConfigs }: ICheckVerifyV2Params) => {
		const { api } = cognigy;
		const { connection, requestId, code, storeLocation, inputKey, contextKey } = config;
		const { applicationId, privateKey } = connection;

		const store = (data: unknown) => {
			if (storeLocation === "context") {
				api.addToContext(contextKey, data, "simple");
			} else {
				(api as any).addToInput(inputKey, data);
			}
		};

		const routeTo = (type: "onVerifyValid" | "onVerifyInvalid") => {
			const child = childConfigs.find(c => c.type === type);
			if (child) api.setNextNode(child.id);
		};

		try {
			const token = generateVonageJWT(applicationId, privateKey);

			const response = await axios.post(
				`https://api.nexmo.com/v2/verify/${encodeURIComponent(requestId)}`,
				{ code },
				{
					headers: {
						Authorization: `Bearer ${token}`,
						"Vonage-Product-Path": "extension-cognigy",
						"Content-Type": "application/json",
						Accept: "application/json"
					},
					// Vonage Verify V2 returns 200 on success; 400/404/409 on failure
					validateStatus: (status) => status < 500
				}
			);

			const result = response.data;
			store(result);

			// HTTP 200 → verified successfully
			if (response.status === 200) {
				routeTo("onVerifyValid");
			} else {
				// 400 Bad Request (wrong code, expired, etc.) → invalid
				routeTo("onVerifyInvalid");
			}
		} catch (error: any) {
			const errData = error.response?.data ?? error.message;
			store(errData);
			routeTo("onVerifyInvalid");
		}
	}
});

export const onVerifyValid = createNodeDescriptor({
	type: "onVerifyValid",
	parentType: "checkVerifyV2",
	defaultLabel: "On Valid",
	appearance: { color: "#61d188", textColor: "white", variant: "mini" }
});

export const onVerifyInvalid = createNodeDescriptor({
	type: "onVerifyInvalid",
	parentType: "checkVerifyV2",
	defaultLabel: "On Invalid",
	appearance: { color: "#cf142b", textColor: "white", variant: "mini" }
});
