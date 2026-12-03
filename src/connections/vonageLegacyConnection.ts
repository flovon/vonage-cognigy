import { IConnectionSchema } from "@cognigy/extension-tools";

export const vonageLegacyConnection: IConnectionSchema = {
	type: "vonage",
	label: "Vonage API Key & Secret (Legacy)",
	fields: [
		{ fieldName: "apiKey" },
		{ fieldName: "apiSecret" }
	]
};
