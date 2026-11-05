import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TrendingDining } from './trending-dining';

describe('TrendingDining', () => {
  let component: TrendingDining;
  let fixture: ComponentFixture<TrendingDining>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrendingDining],
    }).compileComponents();

    fixture = TestBed.createComponent(TrendingDining);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
