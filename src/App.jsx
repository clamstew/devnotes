import styled from "@emotion/styled";
import { IssueTabs } from "./Tabs";
import { ListOfLists } from "./List";
import { Header } from "./Header";
import { EditorModeSwitcher } from "./EditorModeSwitcher";
import { QuickAddListSections } from "./QuickAddSections";
import { Modal, Toast } from "./Modal";
import { DropImport } from "./DropImport";

const AppWrapper = styled.div({
  fontFamily: "var(--nb-font)",
  maxWidth: 1020,
  margin: "0 auto",
  paddingBottom: "calc(32px + env(safe-area-inset-bottom, 0px))",
  minHeight: "100dvh",
  width: "100%",
  overflowX: "hidden"
});

const BodyWrapper = styled.div({
  marginTop: 18,
  padding: "0 4px"
});

export default function App() {
  return (
    <AppWrapper>
      <DropImport />
      <Modal />
      <Toast />
      <Header />

      <BodyWrapper>
        <EditorModeSwitcher />
        <IssueTabs />
        <ListOfLists />
        <div style={{ margin: "0 10px" }}>
          <QuickAddListSections />
        </div>
      </BodyWrapper>
    </AppWrapper>
  );
}
