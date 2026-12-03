import { IConnectionSchema } from "@cognigy/extension-tools";

export const vonageJWTConnection: IConnectionSchema = {
	type: "vonageJWT",
	label: "Vonage Application (JWT)",
	fields: [
		{ fieldName: "applicationId" },
		{ fieldName: "privateKey" }
	]
};
