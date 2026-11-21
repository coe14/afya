import { Provider, Service, type ProviderDocument } from "../../models";
import { ApiError } from "../../utils/ApiError";
import { getCurrentUser } from "../users/user.service";
import type { CreateProviderProfileInput } from "./provider.schema";

// Which service fields to show inside a provider's list of offered services.
const SERVICE_SUMMARY_FIELDS =
  "name slug category pricingModel basePrice defaultDurationMinutes";

/**
 * Returns the provider profile that belongs to this user.
 * The owner also sees the private document links (hidden from everyone else by default).
 */
export async function getMyProviderProfile(
  userId: string,
): Promise<ProviderDocument> {
  const provider = await Provider.findOne({ user: userId })
    .select("+license.documentUrl +identityDocumentUrl")
    .populate("services.service", SERVICE_SUMMARY_FIELDS);

  if (!provider) {
    throw ApiError.notFound("Provider profile not found. Create one first.");
  }

  return provider;
}

/**
 * Creates the provider profile for the logged-in user.
 *
 * `input` must already be validated by createProviderProfileSchema (the controller's job).
 * The new profile starts with verification status "pending" until an admin reviews it.
 */
export async function createProviderProfile(
  userId: string,
  input: CreateProviderProfileInput,
): Promise<ProviderDocument> {
  // 1. Writing data is sensitive: make sure the account is still allowed to act.
  await getCurrentUser(userId);

  // 2. One profile per user.
  if (await Provider.exists({ user: userId })) {
    throw ApiError.conflict("You already have a provider profile");
  }

  const { serviceIds, serviceArea, ...profile } = input;

  // 3. Every chosen service must exist, be active, and be allowed for this profession.
  if (serviceIds.length > 0) {
    const foundServices = await Service.find({
      _id: { $in: serviceIds },
      isActive: true,
    }).select("allowedProfessions");

    const foundIds = new Set(
      foundServices.map((service) => String(service._id)),
    );
    const invalidIds = serviceIds.filter((id) => !foundIds.has(id));
    if (invalidIds.length > 0) {
      throw new ApiError(
        400,
        "INVALID_SERVICES",
        "Some services do not exist or are not available",
        {
          serviceIds: invalidIds,
        },
      );
    }

    // An empty allowedProfessions list means "any profession may offer this service".
    const notAllowedIds = foundServices
      .filter(
        (service) =>
          service.allowedProfessions.length > 0 &&
          !service.allowedProfessions.includes(profile.profession),
      )
      .map((service) => String(service._id));
    if (notAllowedIds.length > 0) {
      throw new ApiError(
        400,
        "SERVICE_NOT_ALLOWED_FOR_PROFESSION",
        `These services cannot be offered by a ${profile.profession}`,
        { serviceIds: notAllowedIds },
      );
    }
  }

  // 4. Save. The owner comes from the token, never from the request body.
  await Provider.create({
    ...profile,
    user: userId,
    services: serviceIds.map((service) => ({ service })),
    serviceArea: {
      // GeoJSON order is [longitude, latitude].
      location: {
        type: "Point",
        coordinates: [
          serviceArea.location.longitude,
          serviceArea.location.latitude,
        ],
      },
      radiusKm: serviceArea.radiusKm,
      city: serviceArea.city,
      region: serviceArea.region,
    },
  });

  // Re-read it so the response has the same shape as GET /me (with service details filled in).
  return getMyProviderProfile(userId);
}
