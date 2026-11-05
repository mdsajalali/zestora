import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ChefTable } from './chef-table';

describe('ChefTable', () => {
  let component: ChefTable;
  let fixture: ComponentFixture<ChefTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChefTable],
    }).compileComponents();

    fixture = TestBed.createComponent(ChefTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
