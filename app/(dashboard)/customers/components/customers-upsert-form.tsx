"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Save, X } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Tx } from "@/components/tx"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { PasswordInput } from "@/components/ui/password-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useCreateCustomer, useUpdateCustomer } from "@/hooks/rq/use-customers-query"
import { useGetPackageList } from "@/hooks/rq/use-packages-query"
import { useMyOrganization } from "@/hooks/rq/use-saas-query"
import { useCan, useRolling } from "@/lib/permissions"
import { useT } from "@/providers/locale-provider"
import { useCustomersStore } from "@/stores/customers-store"
import type { CreateCustomer } from "@/types/customers"
import { connectionType } from "../data/data"
import { type RouterChange, RouterSyncDialog } from "./router-sync-dialog"

/** Login rules apply to new values only: users imported from a router may not meet them. */
export const formSchemaFor = (stored: { username?: string; password?: string }) =>
  formSchema
    .extend({ username: z.string(), password: z.string() })
    .superRefine((values, ctx) => {
      for (const key of ["username", "password"] as const) {
        if (stored[key] !== undefined && values[key] === stored[key]) continue
        const result = formSchema.shape[key].safeParse(values[key])
        if (!result.success) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: result.error.issues[0].message,
          })
        }
      }
    })

export const formSchema = z.object({
  name: z.string({ error: "Name is required" }).min(1, "Name is required").max(255),
  phone: z
    .string({ error: "Phone number is required" })
    .trim()
    .regex(/^(\+8801[3-9]\d{8}|01[3-9]\d{8})$/, {
      message: "Invalid Bangladeshi phone number",
    }),
  package_id: z.string({ error: "Package is required" }),
  connection_type: z.enum(["DHCP", "STATIC", "PPPoE"], "Connection type is required"),
  username: z
    .string({ error: "Username is required" })
    .max(150, "Too long")
    .regex(/^(?![._])(?!.*[._]{2})[a-zA-Z0-9._]+(?<![._])$/, "Invalid format"),
  password: z.string({ error: "Password is required" }).min(5).max(128),

  // optional fields: an emptied input is "", which must be accepted (not treated as an invalid value)
  email: z.email("Invalid email").max(254).or(z.literal("")).optional(),
  address: z.string().max(255).optional(),
  area: z.string().max(120).optional(),
  nid: z
    .string()
    .trim()
    .regex(/^\d{10}$|^\d{13}$|^\d{17}$/, {
      message: "Invalid Bangladeshi NID number (must be 10, 13, or 17 digits)",
    })
    .or(z.literal(""))
    .optional(),
  is_free: z.boolean().optional(),
  connection_start_date: z.string().nullish(),
  subscription_end_date: z.string().nullish(),
  is_active: z.boolean().optional(),
  ip_address: z.string().optional(),
  mac_address: z.string().max(32).optional(),
  credentials: z.any().optional(),
})

export function CustomersUpsertForm() {
  const { setIsUpsertCustomerDialogOpen, customerMutationType } = useCustomersStore()

  const { mutate: triggerCreateCustomer, isPending: isCreateCustomerPending } =
    useCreateCustomer()
  const { mutate: triggerUpdateCustomer, isPending: isUpdateCustomerPending } =
    useUpdateCustomer()

  const { data: packageData } = useGetPackageList()

  const { selectedCustomer } = useCustomersStore()

  const packages = packageData?.results || []

  const { data: organization } = useMyOrganization()
  const { t } = useT()
  const rolling = useRolling()
  const { manage } = useCan()
  const editing = customerMutationType === "edit"
  // an edit waiting for the operator to agree to what it changes on the router
  const [pending, setPending] = useState<{
    payload: CreateCustomer
    changes: RouterChange[]
  } | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(
      formSchemaFor(
        editing
          ? {
              username: selectedCustomer?.username,
              password: selectedCustomer?.password,
            }
          : {},
      ),
    ),
    defaultValues: {
      name: selectedCustomer.name,
      phone: selectedCustomer?.phone,
      email: selectedCustomer?.email || undefined,
      address: selectedCustomer?.address || undefined,
      area: selectedCustomer?.area || undefined,
      nid: selectedCustomer?.nid,
      is_free: selectedCustomer?.is_free,
      package_id: selectedCustomer?.package?.id.toString(),
      connection_start_date: null,
      subscription_end_date: selectedCustomer?.subscription_end_date ?? "",
      // a new customer is active unless the operator says otherwise (the API default already is)
      is_active: selectedCustomer?.is_active ?? true,
      ip_address: selectedCustomer?.ip_address,
      mac_address: selectedCustomer?.mac_address,
      username: selectedCustomer?.username,
      password: selectedCustomer?.password,
      connection_type: selectedCustomer?.connection_type,
      // credentials: {},
    },
  })

  function update(payload: CreateCustomer) {
    triggerUpdateCustomer(
      { payload, uid: selectedCustomer.uid },
      {
        onSuccess: () => setIsUpsertCustomerDialogOpen(false),
        onError: () => setPending(null), // back to the form, where it can be corrected
      },
    )
  }

  /** The same three things the backend pushes to the router. */
  function routerChanges(values: z.infer<typeof formSchema>): RouterChange[] {
    const stored = selectedCustomer
    if (!organization?.router_configured || !stored?.username) return []
    const changes: RouterChange[] = []
    if (values.username !== stored.username) {
      changes.push({ field: "username", from: stored.username, to: values.username })
    }
    if (values.password && values.password !== stored.password) {
      changes.push({ field: "password", from: "" })
    }
    const next = packages.find((p) => String(p.id) === values.package_id)
    const profile = (p?: { name: string; mikrotik_profile?: string }) =>
      p?.mikrotik_profile || p?.name
    if (next && profile(next) !== profile(stored.package)) {
      changes.push({
        field: "profile",
        from: profile(stored.package) ?? "",
        to: profile(next),
      })
    }
    return changes
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const { subscription_end_date, ...rest } = values
    const payload = {
      ...rest,
      package_id: values.package_id ? +values.package_id : undefined,
      // only 30-day ISPs have an expiry date to set, and only admins and managers may set it
      ...(rolling && manage
        ? { subscription_end_date: subscription_end_date || null }
        : {}),
    }

    if (editing) {
      const changes = routerChanges(values)
      if (changes.length) setPending({ payload, changes })
      else update(payload)
      return
    }

    triggerCreateCustomer(payload, {
      onSuccess: () => setIsUpsertCustomerDialogOpen(false),
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <Tx>Basic Information</Tx>
            </CardTitle>
            <CardDescription>Enter the customer’s basic details</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 items-start">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Full Name</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Phone Number</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <InputGroup>
                      <InputGroupAddon>
                        <InputGroupText>+88</InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        {...field}
                        placeholder="1844668099"
                        className="!pl-0.5"
                      />
                    </InputGroup>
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
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="example@gmail.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nid"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>National ID</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter NID" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Area / Zone</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Mirpur, Block C" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>
                    <Tx>Address</Tx>
                  </FormLabel>
                  <FormControl>
                    {/* <Input placeholder="Enter address" {...field} /> */}
                    <Textarea placeholder="Enter address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <Tx>Package & Status</Tx>
            </CardTitle>
            <CardDescription>
              <Tx>Select package and set customer status</Tx>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 items-start">
            <FormField
              control={form.control}
              name="package_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Package</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a package" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {packages.map((pack) => (
                        <SelectItem key={pack.uid} value={pack.id.toString()}>
                          {pack.name}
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
              name="connection_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Connection Type</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select connection type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {connectionType.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <type.icon /> {type.label}
                        </SelectItem>
                      ))}
                      {/* <SelectItem value="PPPoE">PPPoE</SelectItem>
                      <SelectItem value="STATIC"><Tx>Static</Tx></SelectItem>
                      <SelectItem value="DHCP">DHCP</SelectItem> */}
                    </SelectContent>
                  </Select>

                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-6 md:col-span-2">
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="font-normal">
                      <Tx>Active Customer</Tx>
                    </FormLabel>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="is_free"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                    <FormLabel className="font-normal">
                      <Tx>Free Customer</Tx>
                    </FormLabel>
                  </FormItem>
                )}
              />
            </div>
            {rolling && manage && (
              <FormField
                control={form.control}
                name="subscription_end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("customer.expiry")}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <p className="text-muted-foreground text-xs">
                      {t("customer.expiryHint")}
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <Tx>Network Configuration</Tx>
            </CardTitle>
            <CardDescription>
              <Tx>Configure network settings and credentials</Tx>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 items-start">
            <FormField
              control={form.control}
              name="ip_address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>IP Address</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter IP address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mac_address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>MAC Address</Tx>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter MAC address" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Username</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="Enter username" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <Tx>Password</Tx>
                    <span className="text-red-500">*</span>
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="Enter password"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsUpsertCustomerDialogOpen(false)}
          >
            <X />
            <Tx>Cancel</Tx>
          </Button>
          <Button
            type="submit"
            loading={isCreateCustomerPending || isUpdateCustomerPending}
            disabled={isCreateCustomerPending || isUpdateCustomerPending}
          >
            <Save />
            <Tx>{editing ? "Update Customer" : "Create Customer"}</Tx>
          </Button>
        </div>
      </form>
      {pending && (
        <RouterSyncDialog
          name={selectedCustomer.name}
          changes={pending.changes}
          active={pending.payload.is_active !== false}
          loading={isUpdateCustomerPending}
          onConfirm={() => update(pending.payload)}
          onClose={() => setPending(null)}
        />
      )}
    </Form>
  )
}
