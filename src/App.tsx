import { Switch, Route, Router as WouterRouter } from "wouter";
import { MotionConfig } from "motion/react";
import DynoPage from "@/pages/DynoPage";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={DynoPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <MotionConfig reducedMotion="user">
        <Router />
      </MotionConfig>
    </WouterRouter>
  );
}
