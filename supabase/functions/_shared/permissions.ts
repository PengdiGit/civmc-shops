export async function grantedPermissions(admin: any, userId: string): Promise<string[]> {
  const { data, error } = await admin
    .from("account_permissions")
    .select("permissions")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error("Could not load account permissions", error.message);
    return [];
  }
  return data?.permissions || [];
}

export async function protectedTarget(admin: any, target: any): Promise<boolean> {
  if (!target) return true;
  if (target.is_head || target.is_admin || target.is_mod) return true;
  const { data, error } = await admin
    .from("account_permissions")
    .select("permissions")
    .eq("user_id", target.id)
    .maybeSingle();
  if (error) return true;
  return !!(data?.permissions && data.permissions.length);
}
