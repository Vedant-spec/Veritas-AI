export const identityHref = (s: { id: string; status: string }) =>
  `/identity/${s.id}/${s.status === "CAPTURE_PENDING" ? "capture" : s.status === "REFERENCE_PENDING" ? "reference" : "result"}`;
