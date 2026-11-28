// Custom error class used for errors where we want
// to control the HTTP status code returned to the client.
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    // Pass the error message to the built-in Error class.
    super(message);

    // Store the HTTP status code so our global error handler
    // knows what response status to send.
    this.statusCode = statusCode;// this means - the statusCode belonging to this particular object.

    // Makes the error correctly identify itself as an AppError.
    this.name = "AppError";
  }
}