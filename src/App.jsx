import styled from "@emotion/styled";
import { IssueTabs } from "./Tabs";
import { ListOfLists } from "./List";
import { Header } from "./Header";
import { QuickAddListSections } from "./QuickAddSections";
import { Modal, Toast } from "./Modal";
import { DropImport } from "./DropImport";

const AppWrapper = styled.div({
  fontFamily: "var(--nb-font)",
  maxWidth: 1020,
  margin: "0 auto",
  paddingBottom: 32,
  minHeight: "100vh"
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
        <IssueTabs />
        <ListOfLists />
        <div style={{ margin: "0 10px" }}>
          <QuickAddListSections />
        </div>
      </BodyWrapper>
    </AppWrapper>
  );
}
