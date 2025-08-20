import axios from "axios";

const {
  MPESA_ENV = "sandbox",
  MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET,
  MPESA_SHORTCODE,
  MPESA_PASSKEY,
  MPESA_CALLBACK_URL,
} = process.env;

const BASE_URL =
  MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

const basicAuth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString("base64");

const getAccessToken = async () => {
  const { data } = await axios.get(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basicAuth}` },
    timeout: 10000,
  });
  return data.access_token;
};

const timestamp = () => {
  const d = new Date();
  const pad = (n) => (n < 10 ? `0${n}` : n);
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
};

const buildPassword = (ts) =>
  Buffer.from(`${MPESA_SHORTCODE}${MPESA_PASSKEY}${ts}`).toString("base64");

export const stkPush = async ({ amount, phone, accountReference, transactionDesc }) => {
  const ts = timestamp();
  const token = await getAccessToken();

  const payload = {
    BusinessShortCode: MPESA_SHORTCODE,
    Password: buildPassword(ts),
    Timestamp: ts,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phone,                 // customer phone 2547XXXXXXXX
    PartyB: MPESA_SHORTCODE,       // your paybill/shortcode
    PhoneNumber: phone,
    CallBackURL: MPESA_CALLBACK_URL,
    AccountReference: accountReference || "TECH_EVENTS",
    TransactionDesc: transactionDesc || "Ticket purchase",
  };

  const { data } = await axios.post(
    `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
    payload,
    { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
  );

  return data; // contains MerchantRequestID, CheckoutRequestID, ResponseCode, etc.
};
