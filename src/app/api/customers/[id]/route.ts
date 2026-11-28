import { NextRequest, NextResponse } from 'next/server';
import { PrismaCustomerRepository } from '@/infrastructure/database/repositories/PrismaCustomerRepository';
import { getAdminSession } from '@/lib/auth';

const customerRepo = new PrismaCustomerRepository();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const customer = await customerRepo.findById(id);
    if (!customer) {
      return NextResponse.json({ success: false, message: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, customer });
  } catch (error: unknown) {
    console.error('Fetch Customer Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch customer';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const customer = await customerRepo.update(id, body);
    return NextResponse.json({ success: true, customer });
  } catch (error: unknown) {
    console.error('Update Customer Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to update customer';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
