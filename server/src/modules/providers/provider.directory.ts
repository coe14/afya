import { currentDocuments, serviceCity } from './provider.schema';
import type { RequestHandler } from "express";
import { z } from "zod";
import { Provider, User, VERIFICATION_STATUSES } from "../../models";

const directoryQuery = z.object({
  search: z.string().trim().max(100).default(""),
  specialty: z.string().trim().max(50).default(""),
  status: z.enum(VERIFICATION_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});

export const listProviders: RequestHandler = async (req, res) => {
  const { page, limit, search, specialty, status } = directoryQuery.parse(req.query);
  const visibility = req.user?.role === "admin"
    ? (status ? { "verification.status": status } : {})
    : { ...currentDocuments(), "serviceArea.city": { $in: serviceCity.options }, "verification.status": "approved", isAcceptingBookings: true };
  const filters = search.split(/\s+/).filter(Boolean).map((word) => {
    const literal = new RegExp(word.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"), "i");
    return { $or: ["name", "professionLabel", "specialties", "city", "headline"].map(
      (field) => ({ [field]: literal }),
    ) };
  });
  const match = {
    ...(specialty && { $or: [{ specialties: specialty }, { professionLabel: specialty }] }),
    ...(filters.length && { $and: filters }),
  };

  // Only directory fields may reach the response. Apply visibility before counting.
  const [result] = await Provider.aggregate([
    { $match: visibility },
    { $lookup: {
      from: User.collection.name, localField: "user", foreignField: "_id", as: "account",
      pipeline: [
        { $match: { status: "active", role: "provider" } },
        { $project: { firstName: 1, lastName: 1 } },
      ],
    } },
    { $unwind: "$account" },
    { $project: {
      name: { $concat: ["$account.firstName", " ", "$account.lastName"] },
      profession: 1, headline: 1, bio: 1, yearsOfExperience: 1, specialties: 1,
      city: "$serviceArea.city", status: "$verification.status", isAcceptingBookings: 1,
      professionLabel: { $replaceAll: { input: "$profession", find: "_", replacement: " " } },
    } },
    { $facet: {
      specialties: [
        { $project: { fields: { $setUnion: [{ $ifNull: ["$specialties", []] }, ["$professionLabel"]] } } },
        { $unwind: "$fields" }, { $group: { _id: "$fields" } }, { $sort: { _id: 1 } },
      ],
      providers: [
        { $match: match }, { $sort: { name: 1, _id: 1 } },
        { $skip: (page - 1) * limit }, { $limit: limit }, { $unset: "professionLabel" },
      ],
      counts: [{ $match: match }, { $count: "total" }],
    } },
  ]);
  const total = result.counts[0]?.total ?? 0;
  res.json({
    data: { providers: result.providers, specialties: result.specialties.map((item: { _id: string }) => item._id) },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
};
