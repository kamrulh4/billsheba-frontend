import { zodResolver } from "@hookform/resolvers/zod"
import { Save, X } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Tx } from "@/components/tx"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSession } from "@/hooks/rq/use-auth-query"
import { useCreateUser, useUpdateUser } from "@/hooks/rq/use-users-query"
import { useT } from "@/providers/locale-provider"
import { useUsersStore } from "@/stores/users-store"
import { genders, kinds } from "../data/data"

const baseSchema = z.object({
  phone: z.string().max(20),
  email: z.string().email("Enter valid email"),
  // optionals
  first_name: z.string().max(50).optional(),
  last_name: z.string().max(50).optional(),
  gender: z.string().optional(),
  kind: z.string().optional(),
  // what the owner allows this person to see on top of their role
  can_view_accounts: z.boolean().optional(),
  can_view_audit: z.boolean().optional(),
  can_give_discount: z.boolean().optional(),
})

const addSchema = baseSchema
  .extend({
    password: z
      .string({
        error: "Required",
      })
      .min(6, "Password must be at least 6 characters"),
    confirm_password: z
      .string({
        error: "Required",
      })
      .min(6, "Confirm Password must be at least 6 characters"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords don't match",
    path: ["confirm_password"],
  })

const editSchema = baseSchema
  .extend({
    password: z.string().optional(),
    confirm_password: z.string().optional(),
  })
  .refine(
    (data) => {
      // If either password is provided during edit, they must match and meet length
      if (data.password || data.confirm_password) {
        return (
          typeof data.password === "string" &&
          typeof data.confirm_password === "string" &&
          data.password === data.confirm_password &&
          data.password.length >= 6
        )
      }
      return true
    },
    {
      message: "Passwords don't match or are too short",
      path: ["confirm_password"],
    },
  )

export function UsersUpsertForm() {
  const { data: session } = useSession()

  const { setIsUpsertUserDialogOpen, userMutationType, selectedUser } = useUsersStore()
  const { mutate: triggerCreateUser, isPending: isCreateUserPending } = useCreateUser()
  const { mutate: triggerUpdateUser, isPending: isUpdateUserPending } = useUpdateUser()

  // choose schema based on mutation type
  const resolverSchema = userMutationType === "edit" ? editSchema : addSchema

  const form = useForm<z.infer<typeof resolverSchema>>({
    resolver: zodResolver(resolverSchema),
    defaultValues: {
      first_name: selectedUser?.first_name ?? "",
      last_name: selectedUser?.last_name ?? "",
      email: selectedUser?.email ?? "",
      phone: selectedUser?.phone ?? "",
      gender: selectedUser?.gender ?? "",
      kind: selectedUser?.kind ?? "",
      can_view_accounts: selectedUser?.can_view_accounts ?? false,
      can_view_audit: selectedUser?.can_view_audit ?? false,
      can_give_discount: selectedUser?.can_give_discount ?? false,
      // image: selectedUser?.image ?? "",
    },
  })

  const role = session?.kind
  const { t } = useT()
  // only the owner decides who may see the money, and only for people who are not owners themselves
  const isOwner = role === "ADMIN" || role === "OWNER"
  const chosenKind = form.watch("kind")
  const grantable = isOwner && (chosenKind === "MANAGER" || chosenKind === "STAFF")

  function onSubmit(raw: z.infer<typeof resolverSchema>) {
    const values = { ...raw }
    if (!grantable) {
      values.can_view_accounts = undefined
      values.can_view_audit = undefined
      values.can_give_discount = undefined
    }
    if (userMutationType === "edit" && selectedUser?.uid) {
      triggerUpdateUser(
        { payload: values, uid: selectedUser.uid },
        {
          onSuccess: () => setIsUpsertUserDialogOpen(false),
        },
      )
      return
    }
    triggerCreateUser(values, {
      onSuccess: () => setIsUpsertUserDialogOpen(false),
    })
  }

  return (
    <section>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Phone</Tx>
                    <span className="text-red-500">*</span>{" "}
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Email</Tx>
                    <span className="text-red-500">*</span>{" "}
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Password</Tx>
                    {userMutationType === "add" && (
                      <span className="text-red-500">*</span>
                    )}{" "}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirm_password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Confirm Password</Tx>
                    {userMutationType === "add" && (
                      <span className="text-red-500">*</span>
                    )}{" "}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              control={form.control}
              name="first_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>First Name</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="last_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Last Name</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Gender</Tx>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {genders.map((g) => (
                        <SelectItem key={g.value} value={g.value}>
                          <g.icon className="mr-2 h-4 w-4 inline-block" /> {g.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="kind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Kind</Tx>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    defaultValue={field.value}
                    disabled={
                      userMutationType === "edit" && selectedUser.kind === "ADMIN"
                    }
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select kind" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {userMutationType === "edit" && selectedUser.kind === "ADMIN" ? (
                        <>
                          {kinds
                            .filter((k) => ["ADMIN"].includes(k.value))
                            .map((k) => (
                              <SelectItem key={k.value} value={k.value}>
                                <k.icon className="mr-2 h-4 w-4 inline-block" /> {k.label}
                              </SelectItem>
                            ))}
                        </>
                      ) : (
                        <>
                          {kinds
                            .filter(
                              (k) =>
                                !["SUPER_ADMIN", "ADMIN", "OWNER", "CUSTOMER"].includes(
                                  k.value,
                                ),
                            )
                            .map((k) => (
                              <SelectItem key={k.value} value={k.value}>
                                <k.icon className="mr-2 h-4 w-4 inline-block" /> {k.label}
                              </SelectItem>
                            ))}
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {grantable && (
            <fieldset className="space-y-3 rounded-lg border p-4">
              <legend className="px-1 font-medium text-sm">{t("perm.title")}</legend>
              <p className="text-muted-foreground text-xs">{t("perm.hint")}</p>
              {(
                [
                  ["can_view_accounts", "perm.accounts", "perm.accountsHint"],
                  ["can_view_audit", "perm.audit", "perm.auditHint"],
                  ["can_give_discount", "perm.discount", "perm.discountHint"],
                ] as const
              ).map(([name, label, hint]) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem className="flex items-start gap-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={!!field.value}
                          onCheckedChange={(on) => field.onChange(on === true)}
                        />
                      </FormControl>
                      <div className="space-y-0.5">
                        <FormLabel className="font-medium">{t(label)}</FormLabel>
                        <p className="text-muted-foreground text-xs">{t(hint)}</p>
                      </div>
                    </FormItem>
                  )}
                />
              ))}
            </fieldset>
          )}
          {/* <FormField
            control={form.control}
            name="image"
            render={({ field }) => (
              <FormItem>
                <FormLabel><Tx>Image</Tx></FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          /> */}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsUpsertUserDialogOpen(false)}
            >
              <X />
              <Tx>Cancel</Tx>
            </Button>
            <Button
              type="submit"
              loading={isCreateUserPending || isUpdateUserPending}
              disabled={isCreateUserPending || isUpdateUserPending}
            >
              <Save />
              {userMutationType === "edit" ? "Update User" : "Create User"}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  )
}
