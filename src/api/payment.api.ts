import api from "./axiosClient";

export interface CreateQRResponse {
    success: boolean;
    qr_url: string;
    amount: number;
    table: number;
    order_id: number;
    transaction_id: string;
    expires_in: number;
    expired_at: string;
}

export interface CashPaymentResponse {
  success: true;
  payment_method: 'cash';
  order_id: number;
  paid: true;
}

export type CreatePaymentResponse =
  | CashPaymentResponse
  | CreateQRResponse;


export interface PaymentStatusResponse {
    paid: boolean;
}

export interface RequestPaymentResponse {
    success: boolean;
    message: string;
    payment_id: number;
    acknowledged: boolean;
}


export const PaymentApi = {
    /** Tạo QR thanh toán VietQR / SePay */
    createPayment: async (orderId: number, method: 'cash' | 'mobile_payment') => {
        const { data } = await api.post<CreatePaymentResponse>("/sepay/create/",
            {
                order_id: orderId,
                payment_method: method === "cash" ? "cash" : "mobile_payment",
            }
        );
        return data;
    },

    checkStatus: async (orderId: number) => {
        const { data } = await api.get<PaymentStatusResponse>(`/payment/status/${orderId}/`);
        return data;
    },
};
