import * as service from "../services/applications.js";

export async function list(req, res) {
  res.json(await service.listApplications(req.user.id, req.validated.query));
}

export async function getOne(req, res) {
  res.json(await service.getApplication(req.user.id, req.validated.params.id));
}

export async function create(req, res) {
  const application = await service.createApplication(req.user.id, req.validated.body);
  console.log(application);
  console.log(typeof application.id);
  res.status(201).json(application);
}

export async function update(req, res) {
  const { id } = req.validated.params;
  res.json(await service.updateApplication(req.user.id, id, req.validated.body));
}

export async function remove(req, res) {
  await service.deleteApplication(req.user.id, req.validated.params.id);
  res.status(204).end();
}