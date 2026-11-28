import { NextRequest, NextResponse } from 'next/server';
import { PrismaCustomerRepository } from '@/infrastructure/database/repositories/PrismaCustomerRepository';
import { getAdminSession } from '@/lib/auth';

const customerRepo = new PrismaCustomerRepository();

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const customer = await customerRepo.create(body);
    return NextResponse.json({ success: true, customer }, { status: 201 });
  } catch (error: unknown) {
    console.error('Customer Creation Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to create customer';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const customers = await customerRepo.findAll();
    return NextResponse.json({ success: true, customers });
  } catch (error: unknown) {
    console.error('Fetch Customers Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch customers';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
