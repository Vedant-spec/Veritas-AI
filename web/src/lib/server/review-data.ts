import "server-only";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "./page";
import { reviewableCase } from "./services/review";
import { ApiError } from "./api";

export async function loadCase(params: Promise<{ id: string }>) {
  const [{ id }, user] = await Promise.all([params, requireUser(["REVIEWER"])]);
  try {
    return { c: await reviewableCase(id, user.id), user };
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) redirect("/review");
    if (e instanceof ApiError) notFound();
    throw e;
  }
}
