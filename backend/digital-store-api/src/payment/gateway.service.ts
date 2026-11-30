import { BadGatewayException, Injectable } from '@nestjs/common';

type GatewayPayment = {
  id: string;
  status: string;
  pix_code?: string;
};

@Injectable()
export class GatewayService {
  private readonly baseUrl = 'https://www.juntosefaz.com.br/gateway/api/v1';

  async createPixPayment(params: {
    totalCents: number;
    reference: string;
    status?: 'approved' | 'declined' | 'failed';
  }): Promise<GatewayPayment> {
    const res = await fetch(`${this.baseUrl}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GATEWAY_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.totalCents / 100,
        currency: 'BRL',
        method: 'pix',
        reference: params.reference,
        ...(params.status && { status: params.status }),
      }),
    });

    if (!res.ok) {
      throw new BadGatewayException(`Gateway error: ${res.status}`);
    }

    return (await res.json()) as GatewayPayment;
  }
}
