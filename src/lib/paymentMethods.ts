/**
 * The shop's payment QR codes and account details, shown on the order page.
 * Single source of truth: edit here (and replace the images in /public/payment) to change them.
 */
export type PayTab = "esewa" | "khalti" | "bank";

export interface PayMethod {
  label: string;
  qr: string; // image under /public
  alt: string;
  holder: string;
  /** What the "Copy" button copies. */
  copyValue: string;
  copyButtonLabel: string;
  /** Rows shown under the QR. */
  details: { label: string; value: string }[];
}

export const PAY_METHODS: Record<PayTab, PayMethod> = {
  esewa: {
    label: "eSewa",
    qr: "/payment/esewa-qr.png",
    alt: "eSewa QR code for Sagar Thakur",
    holder: "Sagar Thakur",
    copyValue: "9823407226",
    copyButtonLabel: "Copy mobile number",
    details: [
      { label: "Display name", value: "Sagar Thakur" },
      { label: "eSewa ID / mobile", value: "9823407226" },
    ],
  },
  khalti: {
    label: "Khalti",
    qr: "/payment/khalti-qr.png",
    alt: "Khalti QR code for Sagar Thakur",
    holder: "Sagar Thakur",
    copyValue: "9823407226",
    copyButtonLabel: "Copy mobile number",
    details: [
      { label: "Display name", value: "Sagar Thakur" },
      { label: "Khalti ID / mobile", value: "9823407226" },
    ],
  },
  bank: {
    label: "Prabhu Bank",
    qr: "/payment/prabhu-qr.png",
    alt: "Prabhu Bank QR code for Sagar Thakur",
    holder: "SAGAR THAKUR",
    copyValue: "1140198400600015",
    copyButtonLabel: "Copy account number",
    details: [
      { label: "Bank", value: "Prabhu Bank" },
      { label: "Account holder", value: "SAGAR THAKUR" },
      { label: "Account number", value: "1140198400600015" },
      { label: "Branch", value: "TEKU BRANCH" },
    ],
  },
};

export const PAY_TABS = Object.keys(PAY_METHODS) as PayTab[];

export function isPayTab(value: unknown): value is PayTab {
  return typeof value === "string" && (PAY_TABS as string[]).includes(value);
}
