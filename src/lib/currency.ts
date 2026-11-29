export function formatNPR(amount: number): string {
  return `NPR ${Number(amount).toLocaleString("en-IN")}`;
}

/** Short rupee format used by the delivery estimator: "Rs 350". */
export function formatRs(amount: number): string {
  return `Rs ${Number(amount).toLocaleString("en-IN")}`;
}
