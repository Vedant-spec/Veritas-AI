import { fail, route } from "@/lib/server/api";
import { sendVerification } from "@/lib/server/services/verification";

export const POST = route({ limit: [3, 900] }, async ({ user }) => {
  if (user.emailVerifiedAt) fail(409, "Already confirmed");
  await sendVerification(user);
  return { message: "Confirmation link sent." };
});
