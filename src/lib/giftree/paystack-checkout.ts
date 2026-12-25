import { UNLOCK_AMOUNT_KOBO } from "@/lib/giftree/eligibility";

export async function initializePaystack(input: {
  secret: string;
  email: string;
  reference: string;
  callbackUrl: string;
  giftSpaceId: string;
}): Promise<string | null> {
  const response = await fetch(
    "https://api.paystack.co/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: input.email,
        amount: UNLOCK_AMOUNT_KOBO,
        currency: "NGN",
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: { gift_space_id: input.giftSpaceId },
      }),
    },
  );
  if (!response.ok) {
    return null;
  }
  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload) ||
    typeof payload.data !== "object" ||
    payload.data === null ||
    !("authorization_url" in payload.data) ||
    typeof payload.data.authorization_url !== "string"
  ) {
    return null;
  }
  return payload.data.authorization_url;
}
