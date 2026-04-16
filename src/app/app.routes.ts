import { Routes } from '@angular/router';
import { ReacticeformC } from './pages/reacticeform-c/reacticeform-c';
import { FormGroupC } from './pages/form-group/form-group';
import { FormArrayDemo } from './pages/form-array-demo/form-array-demo';
export const routes: Routes = [
  { path: 'ReactiveForm', component: ReacticeformC },
  { path: 'FormGroup', component: FormGroupC },
  { path: 'ReactiveFormArray', component: FormArrayDemo}
];
