/**
 * Turns a database error into a sentence for the admin.
 * Our own functions raise HT… codes with readable messages already
 * (see the migrations); standard Postgres codes get a friendlier wording.
 */
export function friendlyError(error: { code?: string; message: string }): string {
  const { code = "", message } = error;

  if (code.startsWith("HT")) return message;

  switch (code) {
    case "23505": // unique violation
      if (message.includes("lots_code_key")) return "That lot code is already used.";
      if (message.includes("shipments_reference_key"))
        return "That container reference is already used.";
      if (message.includes("roaster_members_pkey"))
        return "That person already belongs to a roaster.";
      return "That already exists.";
    case "23514": // check constraint
      if (message.includes("lots_free_bags_not_negative"))
        return "That would leave fewer bags than are already held or sold.";
      if (message.includes("shipments_arrived_after_departed"))
        return "A container can't arrive before it departed.";
      return "One of the values isn't allowed.";
    case "23503": // foreign key
      return "That is still used elsewhere, so it can't be changed or removed.";
    case "42501":
      return "You don't have permission to do that.";
    default:
      return `Something went wrong: ${message}`;
  }
}
