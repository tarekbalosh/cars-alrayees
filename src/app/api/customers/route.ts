import { NextRequest, NextResponse } from 'next/server';
import { PrismaCustomerRepository } from '@/infrastructure/database/repositories/PrismaCustomerRepository';

const customerRepo = new PrismaCustomerRepository();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const customer = await customerRepo.create(body);
    return NextResponse.json({ success: true, customer }, { status: 201 });
  } catch (error: any) {
    console.error('Customer Creation Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to create customer' }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const customers = await customerRepo.findAll();
    return NextResponse.json({ success: true, customers });
  } catch (error: any) {
    console.error('Fetch Customers Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to fetch customers' }, { status: 400 });
  }
}
