import {Request, Response, NextFunction} from "express";
import { loginUser } from "../services/auth.service";
import { refreshUserSession } from "../services/auth.service";
import { logoutUser } from "../services/auth.service";




export async function loginUserController(req: Request, res: Response, next: NextFunction) {
    try{
        const result = await loginUser(req.body);
        return res.status(200).json(result);
    }catch(error){
        next(error);
    }
}

// Handle requests to exchange a refresh token for new tokens.
export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Ask the service to validate and rotate the supplied refresh token.
    const result = await refreshUserSession(req.body.refreshToken);

    // Return the new access token, refresh token, and user information.
    return res.status(200).json(result);
  } catch (error) {
    // Send failures to the global error handler.
    return next(error);
  }
}
// Handle logout requests from the client.
export async function logoutController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // Pass the refresh token to the service for revocation.
    const result = await logoutUser(req.body.refreshToken);

    // Return the logout confirmation.
    return res.status(200).json(result);
  } catch (error) {
    // Forward unexpected errors to the global error handler.
    return next(error);
  }
}
