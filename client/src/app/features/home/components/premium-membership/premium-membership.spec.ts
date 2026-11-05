import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PremiumMembership } from './premium-membership';

describe('PremiumMembership', () => {
  let component: PremiumMembership;
  let fixture: ComponentFixture<PremiumMembership>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PremiumMembership],
    }).compileComponents();

    fixture = TestBed.createComponent(PremiumMembership);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
