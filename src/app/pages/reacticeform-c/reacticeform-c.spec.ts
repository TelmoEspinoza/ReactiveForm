import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReacticeformC } from './reacticeform-c';

describe('ReacticeformC', () => {
  let component: ReacticeformC;
  let fixture: ComponentFixture<ReacticeformC>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReacticeformC],
    }).compileComponents();

    fixture = TestBed.createComponent(ReacticeformC);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
