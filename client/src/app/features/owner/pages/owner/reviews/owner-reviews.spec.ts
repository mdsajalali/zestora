import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Owner } from '../owner';
import { OwnerReviews } from './owner-reviews';

describe('OwnerReviews', () => {
  let component: OwnerReviews;
  let fixture: ComponentFixture<OwnerReviews>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OwnerReviews],
      providers: [{ provide: Owner, useValue: {} }],
    }).compileComponents();

    fixture = TestBed.createComponent(OwnerReviews);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
