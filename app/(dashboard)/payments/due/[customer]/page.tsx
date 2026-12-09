import { Metadata } from "next"
import { DueCustomerDetail } from "../../components/due-customer-detail"

export const metadata: Metadata = {
  title: "Dues",
  description: "Bills a customer still owes",
}

export default async function DueCustomerPage({
  params,
}: {
  params: Promise<{ customer: string }>
}) {
  const { customer } = await params
  return <DueCustomerDetail customerId={Number(customer)} />
}
