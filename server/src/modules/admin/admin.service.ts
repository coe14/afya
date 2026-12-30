import { currentDocuments } from "../providers/provider.schema";
import { Provider, type ProviderDocument } from "../../models";
import { ApiError } from "../../utils/ApiError";
import {
  buildPaginationMeta,
  type PaginationMeta,
} from "../../utils/pagination";
import { getCurrentUser } from "../users/user.service";
import type { ListProvidersQuery, VerifyProviderInput } from "./admin.schema";

// Admins reviewing a provider need to see the private document links.
const PRIVATE_DOCUMENT_FIELDS = "+license.documentUrl +identityDocumentUrl";
const USER_SUMMARY_FIELDS = "firstName lastName email phone status";
const SERVICE_SUMMARY_FIELDS = "name slug category";

export interface ListProvidersResult {
  providers: ProviderDocument[];
  meta: PaginationMeta;
}

/**
 * Lists provider profiles for the admin dashboard, optionally filtered by verification status.
 *
 * `query` must already be validated by listProvidersQuerySchema.
 */
export async function listProviders(
  query: ListProvidersQuery,
): Promise<ListProvidersResult> {
  const { status, page, limit } = query;

  const filter = status ? { "verification.status": status } : {};

  // The "pending" queue is worked oldest-first; other lists show the newest first.
  // _id is a tie-breaker so profiles created at the same moment keep a stable order between pages.
  const direction = status === "pending" ? 1 : -1;

  const [providers, total] = await Promise.all([
    Provider.find(filter)
      .select(PRIVATE_DOCUMENT_FIELDS)
      .populate("user", USER_SUMMARY_FIELDS)
      .populate("services.service", SERVICE_SUMMARY_FIELDS)
      .sort({ createdAt: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Provider.countDocuments(filter),
  ]);

  return { providers, meta: buildPaginationMeta(page, limit, total) };
}

/** Loads one provider profile with the details an admin needs. */
async function getProviderForAdmin(
  providerId: string,
): Promise<ProviderDocument> {
  const provider = await Provider.findById(providerId)
    .select(PRIVATE_DOCUMENT_FIELDS)
    .populate("user", USER_SUMMARY_FIELDS)
    .populate("services.service", SERVICE_SUMMARY_FIELDS);

  if (!provider) {
    throw ApiError.notFound("Provider not found");
  }

  return provider;
}

/**
 * Approves or rejects a PENDING provider and records who decided and when.
 *
 * `input` must already be validated by verifyProviderSchema (the controller's job).
 */
export async function verifyProvider(
  providerId: string,
  adminId: string,
  input: VerifyProviderInput,
): Promise<ProviderDocument> {
  // Reviewing is a sensitive action: make sure the admin's account is still active.
  await getCurrentUser(adminId);

  // One atomic step: "if this provider is still pending, record the decision".
  // If two admins decide at the same moment, only one of them can succeed.
  const reviewed = await Provider.findOneAndUpdate(
    {
      _id: providerId, "verification.status": "pending",
      ...(input.status === "approved" && currentDocuments()),
    },
    {
      $set: {
        "verification.status": input.status,
        "verification.reviewedBy": adminId,
        "verification.reviewedAt": new Date(),
        ...(input.status === "rejected" && {
          "verification.rejectionReason": input.rejectionReason,
        }),
      },
    },
    { new: true, runValidators: true },
  );

  if (!reviewed) {
    // Nothing was updated. Find out why, so the admin gets a useful answer.
    const existing = await Provider.findById(providerId).select(
      "verification.status",
    );
    if (!existing) {
      throw ApiError.notFound("Provider not found");
    }
    if (existing.verification.status === "pending") {
      throw ApiError.conflict("Approval requires a current license and both HTTPS documents.");
    }
    throw ApiError.conflict(
      `Only pending providers can be reviewed (current status: ${existing.verification.status})`,
      {
        currentStatus: existing.verification.status,
      },
    );
  }

  return getProviderForAdmin(providerId);
}
