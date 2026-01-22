// api/invoice.api.ts
import api from "./axiosClient";

export interface InvoiceInterface {
    id: number;
    order: number;
    amount: number;
    method: "cash" | "credit_card" | "mobile_payment";
    status: "paid" | "unpaid" | "partially_paid" | "canceled";
    invoice_number?: string | null;
    invoice_date: string;
    created_at?: string;
    updated_at?: string;
}

export const InvoiceApi = {
    // Lấy chi tiết hóa đơn
    getById: async (id: number) => {
        const { data } = await api.get<InvoiceInterface>(`/invoices/${id}/`);
        return data;
    },
};
