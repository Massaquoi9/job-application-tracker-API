import * as authService from "../services/auth.js";

export async function register(req, res) {
  const result = await authService.register(req.validated.body);

  console.log(result);
  console.log(typeof result.id);

  res.status(201).json(result);
}

export async function login(req, res) {
  res.json(await authService.login(req.validated.body));
}