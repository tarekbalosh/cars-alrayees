import { NextRequest, NextResponse } from 'next/server';
import { PrismaCustomerRepository } from '@/infrastructure/database/repositories/PrismaCustomerRepository';

const customerRepo = new PrismaCustomerRepository();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const customer = await customerRepo.findById(id);
    if (!customer) {
      return NextResponse.json({ success: false, message: 'Customer not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, customer });
  } catch (error: any) {
    console.error('Fetch Customer Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to fetch customer' }, { status: 400 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const customer = await customerRepo.update(id, body);
    return NextResponse.json({ success: true, customer });
  } catch (error: any) {
    console.error('Update Customer Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to update customer' }, { status: 400 });
  }
}
