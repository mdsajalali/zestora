import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Owner } from '../owner';
import { OwnerBookings } from './owner-bookings';

describe('OwnerBookings', () => {
  let component: OwnerBookings;
  let fixture: ComponentFixture<OwnerBookings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnerBookings],
      providers: [{ provide: Owner, useValue: {} }],
    }).compileComponents();

    fixture = TestBed.createComponent(OwnerBookings);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
