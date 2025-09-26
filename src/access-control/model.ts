import { User } from '../model/user';

// Request parameter interfaces
export interface AuthenticateUserRequestParams {
	// No path parameters for authentication endpoints
}

export interface GetUserRequestParams {
	// No path parameters - user is identified from token
}

// Request body interfaces
export interface AuthenticateUserRequestBody {
	// No body for authentication middleware
}

// Response DTOs
export interface AuthenticatedUserResponse {
	user: User;
	message: string;
}

export interface UserProfileResponse {
	user: User;
}

// Internal types
export interface TokenPayload {
	username: string;
	userId?: number;
	iat?: number;
	exp?: number;
}

export interface AuthenticationContext {
	token: string;
	payload: TokenPayload;
	user?: User;
} 