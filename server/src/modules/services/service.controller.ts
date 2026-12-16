import type { RequestHandler } from "express";
import {
  serviceChanges,
  listServicesQuerySchema,
  type CreateServiceInput,
} from "./service.schema";
import { createService, editService, listServices } from "./service.service";
import { objectIdSchema } from "../providers/provider.schema";

export const getCatalog: RequestHandler = async (req, res) => {
  const { services, meta } = await listServices(listServicesQuerySchema.parse(req.query), true);
  res.json({ data: { services }, meta });
};

export const updateService: RequestHandler = async (req, res) => {
  const service = await editService(objectIdSchema.parse(req.params.id), serviceChanges.parse(req.body));
  res.json({ data: { service } });
};

// GET /api/v1/services
export const getServices: RequestHandler = async (req, res) => {
  // validateBody only covers request bodies, so we parse the query string here.
  // A bad value throws a ZodError, which becomes a 400 response.
  const query = listServicesQuerySchema.parse(req.query);

  const { services, meta } = await listServices(query);

  res.status(200).json({ data: { services }, meta });
};

// POST /api/v1/services  (admin only)
export const addService: RequestHandler = async (req, res) => {
  // validateBody(createServiceSchema) already checked and cleaned this data.
  const input: CreateServiceInput = req.body;

  const service = await createService(input);

  res.status(201).json({ data: { service } });
};
